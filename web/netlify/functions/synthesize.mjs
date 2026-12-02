// POST /api/synthesize  { question, history?, plan, memos: [{agent, text, error?}] }
// Step 3 of "Ask the whole team": the orchestrator combines the expert memos into one answer (streamed).
import { assertConfigured, checkAccess, jsonError, readJson, sseFromStream, streamForAgent, HttpError } from "../lib/claude.mjs";
import { ORCHESTRATOR, EXPERTS, synthesisInstructions, validateQuestion } from "../lib/team.mjs";

export default async (req) => {
  try {
    checkAccess(req);
    const { question, history, plan, memos } = await readJson(req);
    const q = validateQuestion(question);
    if (!plan || !Array.isArray(plan.experts) || !Array.isArray(memos) || !memos.length) {
      throw new HttpError(400, "plan and memos are required");
    }
    const cleanPlan = {
      restated: String(plan.restated ?? "").slice(0, 2000),
      experts: plan.experts.filter((e) => EXPERTS.includes(e?.agent)).slice(0, 6),
    };
    const cleanMemos = memos
      .filter((m) => EXPERTS.includes(m?.agent))
      .slice(0, 6)
      .map((m) => ({ agent: m.agent, text: String(m.text ?? "").slice(0, 20000), error: m.error ? String(m.error).slice(0, 300) : "" }));
    assertConfigured();
    return sseFromStream((signal) =>
      streamForAgent(ORCHESTRATOR, {
        messages: [{ role: "user", content: synthesisInstructions(q, history, cleanPlan, cleanMemos) }],
        effort: "medium",
        signal,
      }),
    );
  } catch (err) {
    return jsonError(err);
  }
};

export const config = { path: "/api/synthesize" };
