# eXPERTS21 web app

A React web app for talking to the Miami coffee shop expert team:

- **Sidebar** with every agent: first name, role, personality (voice and working style) and brain (opus, sonnet or haiku).
- **Chat** with any single expert, with streamed answers and Markdown tables.
- **Ask the whole team:** the orchestrator (Marisol) picks the experts, each expert answers its brief in parallel, and
  Marisol combines their memos into one answer, with any disagreements spelled out.

The agents, their skills, their knowledge folders and the research in `docs/` are read from this repository **at build
time**. Every Claude API call runs in a **Netlify Function**, so your API key stays on Netlify and is never sent to the
browser.

## How it works

```
Browser (React, web/src)                     Netlify Functions (web/netlify/functions)          Claude API
───────────────────────                      ──────────────────────────────────────────          ──────────
Chat with one expert ── POST /api/chat ────▶ chat.mjs: expert's system prompt + history ──────▶ streamed answer
Ask the whole team:
  1. POST /api/plan ────────────────────────▶ plan.mjs: orchestrator returns the panel (JSON) ─▶
  2. POST /api/chat × each expert (parallel) ▶ chat.mjs ────────────────────────────────────────▶
  3. POST /api/synthesize ──────────────────▶ synthesize.mjs: orchestrator combines memos ─────▶
```

- `web/scripts/generate-agents.mjs` runs before every build. It reads `.claude/agents/`, `.claude/skills/`,
  `knowledge/` and `docs/`, and writes:
  - `src/generated/agents.json`: names, personas and models for the sidebar. This goes to the browser and holds no prompts.
  - `netlify/lib/generated/agents-data.mjs`: the full system prompts. This is bundled into the functions only.
- Each expert's system prompt is a web-app preamble, the research library, and then the agent's own instructions,
  preloaded skills and knowledge folder. Both parts use prompt caching, so repeat questions cost much less.
- Brains map to models: `opus` → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`.
  Opus and Sonnet calls turn on server-side refusal fallbacks (`fallbacks: "default"`).
- The team flow runs as three short steps that the browser drives, because each Netlify Function call has a time
  limit (see [Limits](#limits)).
- Chat history is stored only in your browser (localStorage). "Clear" deletes it.

## Deploy to Netlify, step by step

You need a Netlify account and an Anthropic API key (from [platform.claude.com](https://platform.claude.com/), under
API keys). The root `netlify.toml` already holds every build setting, so you don't type any build commands into Netlify.

1. **Push the repo to GitHub.** This repository is already on GitHub (`main` branch).
2. **Create the Netlify project.** In Netlify choose **Add new project → Import an existing project** (older
   dashboards: **Add new site → Import an existing project**). Pick **GitHub**, authorize Netlify if asked, and select
   this repository.
3. **Check the build settings.** Netlify reads them from `netlify.toml`: base directory `web`, build command
   `npm run build`, publish directory `web/dist`, functions directory `web/netlify/functions`. Leave them as shown.
   The branch to deploy is `main`.
4. **Add your API key.** On the same screen, choose **Add environment variables** (or after the first deploy: **Project
   configuration → Environment variables → Add a variable**):
   - Key: `ANTHROPIC_API_KEY`
   - Value: your Anthropic API key (it starts with `sk-ant-`)
   - Scope: at least **Functions**. If your plan offers **Contains secret values**, tick it.
5. **Strongly recommended: add a password.** Add a second variable, `APP_PASSWORD`, set to a password of your choice.
   Without it, anyone who finds your site's URL can chat with the experts **on your API credits**. With it, the app
   asks for the password once and remembers it in that browser.
6. **Deploy.** Click **Deploy**. The build log should show
   `generate-agents: 30 agents, …`, then the Vite build, then **Packaging Functions** listing `chat.mjs`,
   `config.mjs`, `plan.mjs` and `synthesize.mjs`.
7. **If you added the variables after the first deploy**, go to **Deploys → Trigger deploy → Deploy project** so
   the functions pick them up.
8. **Open the site** (`https://[your-project].netlify.app`). Pick an expert in the sidebar and ask a question, or use
   **Ask the whole team**. A yellow banner at the top means `ANTHROPIC_API_KEY` isn't set for the functions.

From then on, every push to `main` rebuilds the site. Changes to agents, skills, knowledge folders or `docs/` show up
in the app after the next deploy.

## Run it on your computer

The API functions need the Netlify CLI. Plain `npm run dev` serves only the front end, and chats will report that the
API isn't available.

```bash
npm install -g netlify-cli
```

```bash
cd web
```

```bash
npm install
```

```bash
export ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

From the repository root (so `netlify.toml` is used):

```bash
cd .. && netlify dev
```

Then open the address it prints (usually http://localhost:8888).

Build only, without serving:

```bash
cd web && npm run build
```

## Configuration

| Environment variable | Required | Purpose |
|----------------------|----------|---------|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key. Used only inside the functions |
| `APP_PASSWORD` | Recommended | Password required to use the API from the app |
| `MODEL_OPUS`, `MODEL_SONNET`, `MODEL_HAIKU` | No | Override the model ID used for each brain, for example to pin a model |

To change an agent's brain, edit `model:` in its `.claude/agents/[name].md` file and push.

## Limits

- **Function time limit.** Netlify documents 60 seconds for streaming functions; a forum report describes cut-offs at
  30 seconds. Each call here is one expert answering once, which normally fits. If an answer is cut off, the app says
  so: try again, or ask a narrower question.
- **No tools in the web app.** Unlike the Claude Code agents, experts here can't browse the web or open files. Their
  research, skills and knowledge folders are included in their prompts instead, and they label anything they couldn't
  verify as Unverified.
- **Costs.** Each message bills your Anthropic account: one model call per expert, and for "Ask the whole team", one
  plan call, one call per expert (usually 2–5) and one combining call. Prompt caching cuts the cost of repeated context.
- **Knowledge folders.** Text files (`.md`, `.txt`, `.csv`, `.json`, `.yaml`) are included, up to 150,000 characters
  per agent. Other files, such as PDFs, are listed but not readable in the web app.
- **Privacy.** The prompts include everything in `docs/` and `knowledge/`. Anyone who can use the app can ask the
  experts about those documents, so set `APP_PASSWORD` and don't put secrets in those folders.
