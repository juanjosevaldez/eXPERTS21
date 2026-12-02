# Ask Victor with the Claude Agent SDK

A small Node.js script that loads **Victor**, the real estate and site selection advisor, together with his
knowledge folder, asks him one question from the command line, and prints his answer. It uses the
[Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) for TypeScript/JavaScript.

Victor is defined in `.claude/agents/site-selection-advisor.md`. Inside the repo his persona name is Tomás; this
script uses the name Victor, the same as the exported skill in `exports/`.

## What the script does

1. Reads Victor's agent file: its YAML frontmatter (description, model, tools, skills) and its system prompt.
2. Reads every text file (`.md`, `.txt`, `.csv`, `.json`, `.yaml`) in `knowledge/site-selection-advisor/` and appends
   it to his prompt, so his knowledge folder is always in context. Other file types, such as PDFs, are listed so he
   can open them with the Read tool.
3. Registers him as a subagent (`AgentDefinition`) with his own model (`sonnet`) and his 8 preloaded skills from
   `.claude/skills/`.
4. Runs `query()` from the repository root with `settingSources: ["project"]`. The main agent delegates the question
   to Victor and prints his answer verbatim.

Only read-only tools are approved (`Read`, `Grep`, `Glob`, `WebSearch`, `WebFetch`, `Skill`, `Agent`), so Victor
can't change files during a run.

## Requirements

- Node.js 18 or later (tested with Node 22).
- An Anthropic API key from [platform.claude.com](https://platform.claude.com/). The SDK runs on API-key
  authentication.

## Install

From the repository root:

```bash
cd sdk
```

```bash
npm install
```

This installs `@anthropic-ai/claude-agent-sdk` (which includes the Claude Code runtime) and `yaml`.

## Set your API key

macOS / Linux (bash or zsh):

```bash
export ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

Windows PowerShell:

```powershell
$env:ANTHROPIC_API_KEY = "sk-ant-your-key-here"
```

Don't commit your key or put it in a file inside this repository.

## Run

Ask Victor a question (from inside `sdk/`):

```bash
node ask-victor.mjs "We found a 1,300 sq ft second-generation cafe space in Wynwood at \$68/sq ft NNN plus about \$18/sq ft in charges. Is the occupancy cost workable, and what should we negotiate?"
```

Or with npm:

```bash
npm run ask -- "Compare Brickell and Coral Gables for our first cafe."
```

Show which agents and tools are used, and the cost of the run, on stderr:

```bash
node ask-victor.mjs --verbose "Which Miami neighborhoods fit a \$250k-\$450k budget?"
```

Check that Victor loads correctly without calling the model (no API key needed):

```bash
node ask-victor.mjs --dry-run "test question"
```

The dry run prints the agent file, model, tools, skills (and whether each one exists), the knowledge files loaded,
the prompt size, and whether the Agent SDK registered Victor. It starts an SDK session to check that last part but
sends no prompt.

Exit codes: `0` success, `1` error (bad arguments, failed load, or a failed run), `2` `ANTHROPIC_API_KEY` not set.

## Giving Victor documents

Put listings, LOIs, traffic counts or rent comps in `knowledge/site-selection-advisor/` (see that folder's README).
They're loaded on the next run. Text files go straight into his prompt, up to 200,000 characters in total. Don't put
secrets or sensitive personal data there.

## Notes

- Costs: each run bills your API account for the main agent (Sonnet) plus Victor (Sonnet), and any web searches he
  makes. `--verbose` prints the cost of the run.
- To change Victor's model, edit `model:` in `.claude/agents/site-selection-advisor.md`. To change the main agent's
  model, edit `MAIN_MODEL` in `ask-victor.mjs`.
- To use the script for another agent, change `AGENT_NAME` (and `PERSONA`) at the top of `ask-victor.mjs`.
