#!/usr/bin/env node
// Ask Victor, the real estate / site selection advisor, a question with the Claude Agent SDK.
//
//   node ask-victor.mjs "Is $68/sq ft NNN in Wynwood workable for a 1,300 sq ft cafe?"
//   node ask-victor.mjs --dry-run "any question"   # load and check Victor, no API call
//   node ask-victor.mjs --verbose "question"       # also log delegation events to stderr
//
// How it works:
//   1. Reads Victor's definition from ../.claude/agents/site-selection-advisor.md (YAML frontmatter + prompt).
//   2. Reads every text document in ../knowledge/site-selection-advisor/ and appends it to his prompt,
//      so his knowledge folder is always in context.
//   3. Registers him as a programmatic subagent (AgentDefinition), which takes precedence over the
//      filesystem copy of the same name, and keeps his model, tools and preloaded skills.
//   4. Runs query() from the repository root with settingSources: ["project"], so CLAUDE.md and the
//      skills in .claude/skills load, and asks the main agent to delegate to Victor and relay his answer.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { query } from "@anthropic-ai/claude-agent-sdk";

const AGENT_NAME = "site-selection-advisor";
const PERSONA = "Victor"; // name used for this advisor outside the repo (see exports/README.md)
const MAIN_MODEL = "sonnet"; // the main thread only delegates and relays; Victor's own model comes from his file
const TEXT_EXTENSIONS = new Set([".md", ".txt", ".csv", ".json", ".yaml", ".yml"]);
const MAX_KNOWLEDGE_CHARS = 200_000;

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGENT_FILE = path.join(REPO_ROOT, ".claude", "agents", `${AGENT_NAME}.md`);
const KNOWLEDGE_DIR = path.join(REPO_ROOT, "knowledge", AGENT_NAME);
const SKILLS_DIR = path.join(REPO_ROOT, ".claude", "skills");

// ---------------------------------------------------------------- arguments
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const verbose = args.includes("--verbose");
const question = args.filter((a) => !a.startsWith("--")).join(" ").trim();

if (!question) {
  console.error('Usage: node ask-victor.mjs [--dry-run] [--verbose] "your question for Victor"');
  process.exit(1);
}

// ---------------------------------------------------------------- load the agent file
function loadAgent(file) {
  if (!existsSync(file)) throw new Error(`Agent file not found: ${file}`);
  const text = readFileSync(file, "utf8");
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`No YAML frontmatter in ${file}`);
  const frontmatter = parseYaml(match[1]);
  if (!frontmatter?.name || !frontmatter?.description) {
    throw new Error(`${file} must define name and description`);
  }
  return { frontmatter, body: match[2].trim() };
}

// ---------------------------------------------------------------- load the knowledge folder
function loadKnowledge(dir) {
  if (!existsSync(dir)) return { block: "", files: [], skipped: [] };
  const files = [];
  const skipped = [];
  const walk = (d) => {
    for (const entry of readdirSync(d).sort()) {
      const full = path.join(d, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (TEXT_EXTENSIONS.has(path.extname(entry).toLowerCase())) files.push(full);
      else skipped.push(path.relative(REPO_ROOT, full));
    }
  };
  walk(dir);

  let total = 0;
  const sections = [];
  for (const f of files) {
    const rel = path.relative(REPO_ROOT, f);
    const content = readFileSync(f, "utf8");
    total += content.length;
    if (total > MAX_KNOWLEDGE_CHARS) {
      throw new Error(`Knowledge folder exceeds ${MAX_KNOWLEDGE_CHARS} characters; trim it or raise MAX_KNOWLEDGE_CHARS`);
    }
    sections.push(`### ${rel}\n\n\`\`\`\n${content.trim()}\n\`\`\``);
  }
  const note = skipped.length
    ? `\n\nNon-text files you can open with the Read tool if relevant: ${skipped.join(", ")}`
    : "";
  const block =
    `## Your knowledge folder (loaded for this run)\n\n` +
    `These are the current contents of \`knowledge/${AGENT_NAME}/\`. You don't need to read them again from disk. ` +
    `They take priority over \`docs/\` and your skills where they conflict.\n\n` +
    sections.join("\n\n") + note;
  return { block, files: files.map((f) => path.relative(REPO_ROOT, f)), skipped };
}

// ---------------------------------------------------------------- build the AgentDefinition
const { frontmatter, body } = loadAgent(AGENT_FILE);
const knowledge = loadKnowledge(KNOWLEDGE_DIR);

// Use the persona name Victor (the repo file may use another first name for the same advisor).
const originalName = body.match(/You are \*\*([^*]+)\*\*, the /)?.[1];
let prompt = originalName ? body.replaceAll(originalName, PERSONA) : body;
prompt = `${prompt}\n\n${knowledge.block}`;

const toolList = (Array.isArray(frontmatter.tools) ? frontmatter.tools : String(frontmatter.tools ?? "").split(","))
  .map((t) => t.trim())
  .filter((t) => t && t !== "Skill"); // skills are passed through `skills`, per the SDK docs
const skills = frontmatter.skills ?? [];
const missingSkills = skills.filter((s) => !existsSync(path.join(SKILLS_DIR, s, "SKILL.md")));

const victor = {
  description: frontmatter.description,
  prompt,
  tools: toolList.length ? toolList : undefined,
  model: frontmatter.model,
  skills,
};

const sdkOptions = {
  cwd: REPO_ROOT,
  settingSources: ["project"], // loads CLAUDE.md and .claude/skills (and .claude/agents, overridden below)
  agents: { [AGENT_NAME]: victor },
  model: MAIN_MODEL,
  // Read-only research tools run without prompts; anything else (Write, Edit, Bash) is not approved.
  allowedTools: ["Agent", "Read", "Grep", "Glob", "WebSearch", "WebFetch", "Skill"],
  maxTurns: 20,
};

// Start an SDK session without sending any prompt, and ask Claude Code which agents it registered.
// No model call is made, so this works without an API key.
async function checkSdkRegistration() {
  const idleInput = (async function* () {
    await new Promise(() => {}); // never yields a user message
  })();
  const q = query({ prompt: idleInput, options: sdkOptions });
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timed out after 60s")), 60_000));
  try {
    const agents = await Promise.race([q.supportedAgents(), timeout]);
    return agents.find((a) => a.name === AGENT_NAME) ?? null;
  } finally {
    q.close();
  }
}

// ---------------------------------------------------------------- dry run: show what was loaded
if (dryRun) {
  console.log(`Agent:      ${frontmatter.name}  (persona: ${PERSONA}${originalName && originalName !== PERSONA ? `, was ${originalName} in the file` : ""})`);
  console.log(`File:       ${path.relative(REPO_ROOT, AGENT_FILE)}`);
  console.log(`Model:      ${victor.model ?? "(default)"}`);
  console.log(`Tools:      ${toolList.join(", ")}`);
  console.log(`Skills:     ${skills.length} preloaded${missingSkills.length ? `; MISSING: ${missingSkills.join(", ")}` : ", all found in .claude/skills"}`);
  console.log(`Knowledge:  ${knowledge.files.length} file(s): ${knowledge.files.join(", ") || "(none)"}${knowledge.skipped.length ? `; skipped non-text: ${knowledge.skipped.join(", ")}` : ""}`);
  console.log(`Prompt:     ${prompt.length} characters; signs as "${prompt.match(/Sign your answer "([^"]+)"/)?.[1] ?? "?"}"`);
  console.log(`Question:   ${question}`);
  console.log(`API key:    ${process.env.ANTHROPIC_API_KEY ? "set" : "NOT set (required for a real run)"}`);
  if (missingSkills.length) process.exit(1);
  try {
    const registered = await checkSdkRegistration();
    if (!registered) {
      console.error(`SDK:        Claude Code did NOT register "${AGENT_NAME}"`);
      process.exit(1);
    }
    console.log(`SDK:        registered "${registered.name}" (model: ${registered.model ?? "default"})`);
  } catch (err) {
    console.error(`SDK:        could not start a session to check registration: ${err.message}`);
    process.exit(1);
  }
  console.log("\nDry run OK: Victor loaded and registered with the Agent SDK. No model call was made.");
  process.exit(0);
}

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set. Export it first (see sdk/README.md), or use --dry-run to check loading only.");
  process.exit(2);
}

// ---------------------------------------------------------------- run
const mainPrompt =
  `Use the ${AGENT_NAME} agent (${PERSONA}) to answer the consultant's question below. ` +
  `Pass the question to it unchanged, wait for its report, then reply with its answer verbatim and nothing else.\n\n` +
  `Question: ${question}`;

let exitCode = 0;
try {
  for await (const message of query({
    prompt: mainPrompt,
    options: sdkOptions,
  })) {
    if (verbose) {
      if (message.type === "assistant") {
        for (const block of message.message.content ?? []) {
          if (block.type === "tool_use" && (block.name === "Agent" || block.name === "Task")) {
            console.error(`[delegating to ${block.input?.subagent_type ?? "subagent"}]`);
          } else if (block.type === "tool_use") {
            console.error(`[${message.parent_tool_use_id ? PERSONA : "main"} uses ${block.name}]`);
          }
        }
      } else if (message.type === "system" && message.subtype === "init") {
        console.error(`[session ${message.session_id}; agents: ${(message.agents ?? []).join(", ")}]`);
      }
    }
    if (message.type === "result") {
      if (message.subtype === "success") {
        console.log(message.result);
      } else {
        console.error(`Run ended with ${message.subtype}: ${(message.errors ?? []).join("; ")}`);
        exitCode = 1;
      }
      if (verbose) console.error(`[cost: $${message.total_cost_usd?.toFixed(4)}; turns: ${message.num_turns}]`);
    }
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  exitCode = 1;
}
process.exit(exitCode);
