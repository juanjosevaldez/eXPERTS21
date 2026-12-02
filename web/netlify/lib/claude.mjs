// Shared server-side helpers for the Netlify Functions. Runs only on Netlify, never in the browser.
// The Anthropic API key is read from the ANTHROPIC_API_KEY environment variable.

import Anthropic from "@anthropic-ai/sdk";
import { timingSafeEqual } from "node:crypto";
import { AGENTS, RESEARCH } from "./generated/agents-data.mjs";

export { AGENTS };

// Agent "brains" (the model: field in each agent file) -> Claude model IDs. Override with env vars if needed.
const MODEL_IDS = {
  opus: process.env.MODEL_OPUS || "claude-opus-5-5",
  sonnet: process.env.MODEL_SONNET || "claude-sonnet-5-5",
  haiku: process.env.MODEL_HAIKU || "claude-haiku-5-5",
};
// Server-side refusal fallbacks are available for Opus 5.5 and Sonnet 5.5, not Haiku.
const FALLBACK_TIERS = new Set(["opus", "sonnet"]);

export function modelFor(agentName) {
  const tier = AGENTS[agentName]?.model ?? "sonnet";
  return { tier, id: MODEL_IDS[tier] ?? tier };
}

const WEB_PREAMBLE = `You are one of the advisors in the eXPERTS21 web app, an expert team helping a consultant open an independent specialty coffee shop in Miami, Florida. The consultant is chatting with you in a browser.

How this web app differs from Claude Code:
- You have no tools here. You cannot open files, browse the web or call other agents. Everything your instructions tell you to read is already included in full: the research library (docs/) below, and your preloaded skills and knowledge folder after your role instructions. Treat "read X" as "use the included copy of X" and cite files by path.
- You cannot check facts on the web here. Label time-sensitive facts you could not verify as Unverified and say how the consultant can check them.
- Put questions for other experts under Hand-offs. The consultant can ask those experts from the sidebar, or use "Ask the whole team".
- Write in Markdown. Use tables where they help.`;

const STATIC_PREFIX = `${WEB_PREAMBLE}\n\n${RESEARCH}`;

/** System prompt as two cacheable blocks: the shared prefix (same for every agent), then the agent's own prompt. */
export function systemFor(agentName) {
  const agent = AGENTS[agentName];
  if (!agent) throw new HttpError(400, `Unknown agent "${agentName}"`);
  return [
    { type: "text", text: STATIC_PREFIX, cache_control: { type: "ephemeral" } },
    { type: "text", text: `# Your role\n\n${agent.agentPrompt}`, cache_control: { type: "ephemeral" } },
  ];
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Optional shared password (APP_PASSWORD env var) so a public site can't spend your API credits. */
export function checkAccess(req) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return;
  const given = req.headers.get("x-app-password") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new HttpError(401, "password_required");
  }
}

export async function readJson(req) {
  if (req.method !== "POST") throw new HttpError(405, "Use POST");
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "Body must be JSON");
  }
}

/** Validates a chat history from the browser: alternating user/assistant strings, ending with the user. */
export function validateMessages(messages, { maxMessages = 40, maxChars = 120_000 } = {}) {
  if (!Array.isArray(messages) || messages.length === 0) throw new HttpError(400, "messages must be a non-empty array");
  const trimmed = messages.slice(-maxMessages);
  while (trimmed.length && trimmed[0].role !== "user") trimmed.shift();
  let total = 0;
  for (const m of trimmed) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) {
      throw new HttpError(400, "Each message needs role user|assistant and non-empty string content");
    }
    total += m.content.length;
  }
  if (total > maxChars) throw new HttpError(413, "Conversation too long; start a new chat");
  if (!trimmed.length || trimmed.at(-1).role !== "user") throw new HttpError(400, "Last message must be from the user");
  return trimmed.map((m) => ({ role: m.role, content: m.content }));
}

export function assertConfigured() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new HttpError(500, "ANTHROPIC_API_KEY is not set in the Netlify environment variables");
  }
}

let client;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new HttpError(500, "ANTHROPIC_API_KEY is not set in the Netlify environment variables");
  }
  client ??= new Anthropic(); // reads ANTHROPIC_API_KEY
  return client;
}

/** Turns SDK errors into short messages that are safe to show in the browser. */
export function describeError(err) {
  if (err instanceof HttpError) return { status: err.status, message: err.message };
  if (err instanceof Anthropic.AuthenticationError) return { status: 502, message: "The Anthropic API rejected the API key. Check ANTHROPIC_API_KEY in Netlify." };
  if (err instanceof Anthropic.PermissionDeniedError) return { status: 502, message: "The API key doesn't have access to this model." };
  if (err instanceof Anthropic.RateLimitError) return { status: 429, message: "Rate limited by the Anthropic API. Wait a moment and try again." };
  if (err instanceof Anthropic.BadRequestError) return { status: 502, message: `The Anthropic API rejected the request: ${err.message}` };
  if (err instanceof Anthropic.InternalServerError) return { status: 503, message: "The Anthropic API is overloaded or unavailable. Try again shortly." };
  if (err instanceof Anthropic.APIConnectionError) return { status: 503, message: "Couldn't reach the Anthropic API." };
  if (err instanceof Anthropic.APIError) return { status: 502, message: `Anthropic API error ${err.status}: ${err.message}` };
  return { status: 500, message: "Unexpected server error" };
}

/**
 * Starts a streamed Messages request for an agent. Opus and Sonnet agents use the beta endpoint with
 * server-side refusal fallbacks ("default" routing); Haiku agents use the standard endpoint.
 */
export function streamForAgent(agentName, { messages, effort = "medium", maxTokens = 16000, outputFormat, signal }) {
  const { tier, id } = modelFor(agentName);
  const params = {
    model: id,
    max_tokens: maxTokens,
    system: systemFor(agentName),
    messages,
    output_config: { effort, ...(outputFormat ? { format: outputFormat } : {}) },
  };
  const anthropic = getClient();
  if (FALLBACK_TIERS.has(tier)) {
    return anthropic.beta.messages.stream(
      { ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" },
      { signal },
    );
  }
  return anthropic.messages.stream(params, { signal });
}

/**
 * Pipes a Claude stream to the browser as Server-Sent Events:
 *   {type:"text", text}            text delta
 *   {type:"notice", message}       e.g. a refusal fallback switched models
 *   {type:"done", stop_reason, model, usage, text}
 *   {type:"error", message}
 * `onFinal(message, text)` may return extra fields to merge into the done event.
 */
export function sseFromStream(startStream, { forwardText = true, onFinal } = {}) {
  const encoder = new TextEncoder();
  const abort = new AbortController();
  const body = new ReadableStream({
    async start(controller) {
      const send = (obj) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let text = "";
      try {
        const stream = startStream(abort.signal);
        for await (const event of stream) {
          if (event.type === "content_block_start" && event.content_block?.type === "fallback") {
            const b = event.content_block;
            send({ type: "notice", message: `${b.from?.model ?? "The model"} declined; ${b.to?.model ?? "a fallback model"} continued.` });
          } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            text += event.delta.text;
            if (forwardText) send({ type: "text", text: event.delta.text });
            else send({ type: "progress" });
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          send({ type: "error", message: `The model declined this request${final.stop_details?.category ? ` (${final.stop_details.category})` : ""}. Try rephrasing.` });
        } else {
          const extra = onFinal ? await onFinal(final, text) : {};
          send({
            type: "done",
            stop_reason: final.stop_reason,
            model: final.model,
            usage: {
              input_tokens: final.usage?.input_tokens,
              output_tokens: final.usage?.output_tokens,
              cache_read_input_tokens: final.usage?.cache_read_input_tokens,
            },
            ...extra,
          });
        }
      } catch (err) {
        if (!abort.signal.aborted) {
          const { message } = describeError(err);
          if (!(err instanceof HttpError) && !(err instanceof Anthropic.APIError)) console.error(err);
          send({ type: "error", message });
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      abort.abort(); // browser closed the connection: stop the Claude request too
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform" },
  });
}

export function jsonError(err) {
  const { status, message } = describeError(err);
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}
