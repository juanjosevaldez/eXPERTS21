// POST /api/chat  { agent, messages: [{role, content}] }
// Streams one expert's answer as Server-Sent Events.
import {
  AGENTS, assertConfigured, checkAccess, jsonError, readJson, sseFromStream, streamForAgent, validateMessages, HttpError,
} from "../lib/claude.mjs";

export default async (req) => {
  try {
    checkAccess(req);
    const { agent, messages } = await readJson(req);
    if (typeof agent !== "string" || !AGENTS[agent]) throw new HttpError(400, "Unknown agent");
    const history = validateMessages(messages);
    assertConfigured();
    return sseFromStream((signal) => streamForAgent(agent, { messages: history, effort: "medium", signal }));
  } catch (err) {
    return jsonError(err);
  }
};

export const config = { path: "/api/chat" };
