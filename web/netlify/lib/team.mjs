// Helpers for "Ask the whole team" (orchestrator) requests.
import { AGENTS, HttpError } from "./claude.mjs";

export const ORCHESTRATOR = "orchestrator";
export const EXPERTS = Object.keys(AGENTS).filter((n) => n !== ORCHESTRATOR && n !== "meta-agent").sort();
export const MAX_PANEL = 6;

export function validateQuestion(question) {
  if (typeof question !== "string" || !question.trim()) throw new HttpError(400, "question is required");
  if (question.length > 8000) throw new HttpError(413, "Question too long");
  return question.trim();
}

/** Earlier team questions and answers from the same browser session (last 3), as context. */
export function historyText(history) {
  if (!Array.isArray(history) || !history.length) return "";
  const items = history
    .slice(-3)
    .filter((h) => h && typeof h.question === "string" && typeof h.answer === "string")
    .map((h, i) => `### Earlier question ${i + 1}\n${h.question.slice(0, 2000)}\n\n### Team answer\n${h.answer.slice(0, 4000)}`);
  return items.length ? `## Earlier in this conversation\n\n${items.join("\n\n")}\n\n` : "";
}

export function persona(name) {
  const a = AGENTS[name];
  return a ? `${a.first} (${name}, ${a.title})` : name;
}

export const PLAN_SCHEMA = {
  type: "json_schema",
  schema: {
    type: "object",
    properties: {
      restated: { type: "string", description: "The consultant's question restated in one line, with the decision behind it" },
      mode: { type: "string", enum: ["panel", "direct"] },
      direct_answer: { type: "string", description: "Full Markdown answer when mode is direct; empty string when mode is panel" },
      experts: {
        type: "array",
        description: "The panel, smallest set that covers the question; empty when mode is direct",
        items: {
          type: "object",
          properties: {
            agent: { type: "string", enum: EXPERTS },
            task: { type: "string", description: "Self-contained brief for this expert: sub-question, known facts and constraints, relevant docs/ files, what to return" },
          },
          required: ["agent", "task"],
          additionalProperties: false,
        },
      },
    },
    required: ["restated", "mode", "direct_answer", "experts"],
    additionalProperties: false,
  },
};

export function planInstructions(question, history) {
  return `${historyText(history)}## New question from the consultant

${question}

## Your task (step 1 of 3 in the web app)

You are planning, not answering. In this web app the app itself runs the experts you choose (in parallel), then sends their memos back to you to combine. Using your expert-team-routing skill:
- If the research library already answers the question and no judgment is needed, set mode to "direct" and write the complete answer in direct_answer (Markdown, your usual answer format), with experts empty.
- Otherwise set mode to "panel" and choose the smallest panel that covers it: usually 2 to 5 experts, never more than ${MAX_PANEL}. For anything that commits money or signs a document, include finance, legal or permits, and risk. For strategic or go/no-go questions, include engagement-lead.
- Write each expert a self-contained brief: their specific sub-question, the facts and constraints given so far, the docs/ files that matter, and what to return (an advisory memo under 350 words). Experts can't see this conversation or each other.

Return only the JSON object.`;
}

/** Cleans the model's plan: known experts only, no duplicates, panel size capped. */
export function sanitizePlan(raw) {
  let plan;
  try {
    plan = JSON.parse(raw);
  } catch {
    throw new HttpError(502, "The orchestrator returned an unreadable plan. Try again.");
  }
  const seen = new Set();
  const experts = (Array.isArray(plan.experts) ? plan.experts : [])
    .filter((e) => e && EXPERTS.includes(e.agent) && typeof e.task === "string" && !seen.has(e.agent) && seen.add(e.agent))
    .slice(0, MAX_PANEL);
  const mode = plan.mode === "direct" || !experts.length ? "direct" : "panel";
  return {
    restated: String(plan.restated ?? ""),
    mode,
    direct_answer: mode === "direct" ? String(plan.direct_answer || "The orchestrator didn't produce an answer. Try rephrasing the question.") : "",
    experts: mode === "panel" ? experts : [],
  };
}

export function synthesisInstructions(question, history, plan, memos) {
  const memoText = memos
    .map((m) => `<memo from="${persona(m.agent)}"${m.error ? ' status="failed"' : ""}>\n${m.text || "(no answer: " + (m.error || "unknown error") + ")"}\n</memo>`)
    .join("\n\n");
  return `${historyText(history)}## Consultant's question

${question}

## Your plan
${plan.restated}

Experts briefed: ${plan.experts.map((e) => persona(e.agent)).join("; ")}

## Expert memos

${memoText}

## Your task (step 3 of 3 in the web app)

Combine these memos into one answer for the consultant, using your cross-agent-synthesis skill: one set of numbers, explicit trade-offs and disagreements (say who holds each view, by first name), a clear recommendation, top risks, next steps and open questions. If a memo failed or is missing something important, say what is missing instead of inventing it. Keep the certainty labels. Sign the answer as yourself.`;
}
