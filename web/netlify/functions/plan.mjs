// POST /api/plan  { question, history? }
// Step 1 of "Ask the whole team": the orchestrator picks the panel and writes each expert's brief.
// Streams progress events, then {type:"done", plan}.
import { assertConfigured, checkAccess, jsonError, readJson, sseFromStream, streamForAgent } from "../lib/claude.mjs";
import { ORCHESTRATOR, PLAN_SCHEMA, planInstructions, sanitizePlan, validateQuestion } from "../lib/team.mjs";

export default async (req) => {
  try {
    checkAccess(req);
    const { question, history } = await readJson(req);
    const q = validateQuestion(question);
    assertConfigured();
    return sseFromStream(
      (signal) =>
        streamForAgent(ORCHESTRATOR, {
          messages: [{ role: "user", content: planInstructions(q, history) }],
          effort: "low",
          maxTokens: 16000,
          outputFormat: PLAN_SCHEMA,
          signal,
        }),
      { forwardText: false, onFinal: (_final, text) => ({ plan: sanitizePlan(text) }) },
    );
  } catch (err) {
    return jsonError(err);
  }
};

export const config = { path: "/api/plan" };
