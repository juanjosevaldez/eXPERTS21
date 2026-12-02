// Build-time generator: reads the expert team from this repository and writes
//   src/generated/agents.json                 public data for the sidebar (no prompts)
//   netlify/lib/generated/agents-data.mjs     server-only system prompts for the Netlify Functions
//
// Sources: ../.claude/agents/*.md, ../.claude/skills/*/SKILL.md, ../knowledge/[agent]/, ../docs/*.md
// Runs automatically before `vite build` and `vite` (see package.json).

import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(WEB, "..");
const AGENTS_DIR = path.join(REPO, ".claude", "agents");
const SKILLS_DIR = path.join(REPO, ".claude", "skills");
const KNOWLEDGE_DIR = path.join(REPO, "knowledge");
const DOCS_DIR = path.join(REPO, "docs");
const TEXT_EXT = new Set([".md", ".txt", ".csv", ".json", ".yaml", ".yml"]);
const MAX_KNOWLEDGE_CHARS = 150_000; // per agent

// Team groups, in sidebar order. Agents not listed fall back to the "Team:" line in their prompt.
const GROUP_ORDER = [
  "Coordination", "Strategy & market", "Coffee & product", "Finance", "Legal & regulatory",
  "Design, build & technology", "Operations & people", "Marketing & growth", "Team maintenance",
];

function splitFrontmatter(file) {
  const text = readFileSync(file, "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`No frontmatter in ${path.relative(REPO, file)}`);
  return { fm: parseYaml(m[1]) ?? {}, body: m[2].trim() };
}

function readTextFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d).sort()) {
      const full = path.join(d, e);
      if (statSync(full).isDirectory()) walk(full);
      else out.push({ rel: path.relative(REPO, full), full, text: TEXT_EXT.has(path.extname(e).toLowerCase()) });
    }
  };
  walk(dir);
  return out;
}

// ---------------------------------------------------------------- research library (docs/)
// Research files and the roster; the how-to guide and agent-brains table are for humans and are left out to save tokens.
const EXCLUDED_DOCS = new Set(["how-to-talk-to-your-experts.md", "agent-brains.md"]);
const docFiles = readdirSync(DOCS_DIR).filter((f) => f.endsWith(".md") && !EXCLUDED_DOCS.has(f)).sort();
const research =
  "# Research library (docs/)\n\nFull copies of the files in `docs/`. Cite them by path.\n\n" +
  docFiles.map((f) => `<file path="docs/${f}">\n${readFileSync(path.join(DOCS_DIR, f), "utf8").trim()}\n</file>`).join("\n\n");

// ---------------------------------------------------------------- skills
const skillCache = new Map();
function skillText(name) {
  if (!skillCache.has(name)) {
    const file = path.join(SKILLS_DIR, name, "SKILL.md");
    if (!existsSync(file)) throw new Error(`Skill "${name}" not found (${path.relative(REPO, file)})`);
    skillCache.set(name, splitFrontmatter(file).body);
  }
  return skillCache.get(name);
}

// ---------------------------------------------------------------- agents
const publicAgents = [];
const serverAgents = {};

for (const file of readdirSync(AGENTS_DIR).filter((f) => f.endsWith(".md")).sort()) {
  const { fm, body } = splitFrontmatter(path.join(AGENTS_DIR, file));
  const name = fm.name;
  if (!name || !fm.description) throw new Error(`${file}: name and description are required`);

  const persona = body.match(/You are \*\*([^*]+)\*\*, the ([^.\n]+)\./);
  const first = persona?.[1] ?? name;
  const title = persona?.[2] ?? name;
  const voice = body.match(/\*\*Voice:\*\* (.+)/)?.[1] ?? "";
  const style = body.match(/\*\*Working style:\*\* (.+)/)?.[1] ?? "";
  let group = body.match(/Team: ([^.]+)\./)?.[1];
  if (name === "orchestrator") group = "Coordination";
  if (name === "meta-agent") group = "Team maintenance";
  if (name === "engagement-lead") group = "Coordination";
  const roleId = body.match(/\((A\d+)\)/)?.[1] ?? "";

  // knowledge folder
  const kfiles = readTextFiles(path.join(KNOWLEDGE_DIR, name));
  let ktotal = 0;
  const ksections = [];
  for (const f of kfiles.filter((k) => k.text)) {
    const t = readFileSync(f.full, "utf8").trim();
    ktotal += t.length;
    if (ktotal > MAX_KNOWLEDGE_CHARS) throw new Error(`knowledge/${name} exceeds ${MAX_KNOWLEDGE_CHARS} characters`);
    ksections.push(`<file path="${f.rel}">\n${t}\n</file>`);
  }
  const binaries = kfiles.filter((k) => !k.text).map((k) => k.rel);
  const knowledge =
    `# Your knowledge folder (knowledge/${name}/)\n\nFull copies of the text documents in your knowledge folder.\n\n` +
    (ksections.join("\n\n") || "(empty)") +
    (binaries.length ? `\n\nOther files in the folder that this web app cannot show you: ${binaries.join(", ")}.` : "");

  // preloaded skills
  const skills = fm.skills ?? [];
  const skillsBlock =
    `# Your preloaded skills\n\n` +
    skills.map((s) => `<skill name="${s}">\n${skillText(s)}\n</skill>`).join("\n\n");

  serverAgents[name] = {
    first,
    title,
    model: fm.model ?? "sonnet",
    agentPrompt: `${body}\n\n${skillsBlock}\n\n${knowledge}`,
  };

  publicAgents.push({
    name,
    roleId,
    first,
    title,
    group: group ?? "Other",
    model: fm.model ?? "sonnet",
    voice,
    style,
    description: fm.description,
    skills,
    knowledgeFiles: kfiles.map((k) => k.rel),
  });
}

publicAgents.sort((a, b) => {
  const g = (x) => (GROUP_ORDER.indexOf(x.group) + 1 || 99);
  return g(a) - g(b) || (a.name === "orchestrator" ? -1 : b.name === "orchestrator" ? 1 : 0) || a.roleId.localeCompare(b.roleId);
});

for (const required of ["orchestrator"]) {
  if (!serverAgents[required]) throw new Error(`Required agent "${required}" not found in .claude/agents`);
}

// ---------------------------------------------------------------- write outputs
const pubDir = path.join(WEB, "src", "generated");
const srvDir = path.join(WEB, "netlify", "lib", "generated");
mkdirSync(pubDir, { recursive: true });
mkdirSync(srvDir, { recursive: true });

writeFileSync(
  path.join(pubDir, "agents.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), groups: GROUP_ORDER, agents: publicAgents }, null, 2),
);
writeFileSync(
  path.join(srvDir, "agents-data.mjs"),
  `// GENERATED by scripts/generate-agents.mjs - do not edit. Server-side only.\n` +
    `export const RESEARCH = ${JSON.stringify(research)};\n` +
    `export const AGENTS = ${JSON.stringify(serverAgents)};\n`,
);

const kCount = publicAgents.reduce((n, a) => n + a.knowledgeFiles.length, 0);
console.log(
  `generate-agents: ${publicAgents.length} agents, ${skillCache.size} skills, ${docFiles.length} docs, ${kCount} knowledge files`,
);
