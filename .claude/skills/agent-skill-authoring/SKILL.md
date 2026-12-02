---
name: agent-skill-authoring
description: "How to create and improve Claude Code project subagents (.claude/agents) and skills (.claude/skills) for this team, following the official format. Use when adding, changing or reviewing agents or skills."
---

# Agent & skill authoring (Claude Code format)

## Subagent file — `.claude/agents/[name].md`
```
---
name: kebab-case-name            # required, unique, no ':'
description: When to delegate…   # required; start with the role, then "Use for/when …"
tools: Read, Grep, Glob, WebSearch, WebFetch   # optional allowlist; omit to inherit all
model: inherit                   # sonnet | opus | haiku | fable | full id | inherit
color: blue                      # red, blue, green, yellow, purple, orange, pink, cyan
skills:                          # preloaded in full at startup (max 32)
  - cited-research
---
System prompt in Markdown (the agent does NOT get the Claude Code system prompt).
```
- Opening `---` must be line 1; YAML must parse; unknown fields are silently ignored (camelCase: `maxTurns`, `disallowedTools`, `permissionMode`, `memory`, `effort`).
- Give `Agent` in `tools` only to coordinators (it lets a subagent spawn subagents, max 3 layers deep).
- `memory: project` gives a persistent `.claude/agent-memory/[name]/` dir (and adds Read/Write/Edit).

## Skill — `.claude/skills/[skill-name]/SKILL.md`
```
---
name: skill-name                 # defaults to directory name; becomes /skill-name
description: What it does. Use when …   # key use case first; ≤1,536 chars with when_to_use
---
Concise instructions / reference.
```
- Optional: `when_to_use`, `argument-hint`, `user-invocable: false` (Claude-only background knowledge), `disable-model-invocation: true` (user-only; **cannot be preloaded into agents**), `allowed-tools`, `context: fork` + `agent: [name]` (run in a subagent), `paths`.
- Keep SKILL.md < 500 lines; put long references in sibling files and link them.
- Every line of a loaded skill costs context — be concise, state what to do.

## Team conventions
1. Domain content comes from `docs/`; cite files; mark estimates **(est.)**.
2. New expert → add to `docs/expert-roster.md` (Parts 1–4), the routing table in `.claude/skills/expert-team-routing/SKILL.md`, the orchestrator's expert table, `docs/agent-brains.md`, `knowledge/README.md` and `CLAUDE.md`.
3. Every agent preloads the three core skills: `cited-research`, `research-library`, `advisory-memo`.
4. Shared knowledge belongs in a skill, not copied into several agents.
5. Keep total agents between 10 and 50.
6. Every agent has `knowledge/[name]/README.md` (what documents belong there) and a "Before every answer: read your knowledge folder" section in its prompt.
7. Every agent has a persona (first name, voice, working style) and a `model`: **opus** for deep strategy, legal and finance judgment; **sonnet** for most specialist work; **haiku** for fast, simple lookups. Record both in `docs/agent-brains.md`.
8. After any change run: `python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py`.
9. Prefer improving an existing agent/skill over adding a near-duplicate. Never delete without explicit instruction.
