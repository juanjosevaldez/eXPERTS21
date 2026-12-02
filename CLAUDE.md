# eXPERTS21 — Expert team for a Miami specialty coffee shop

This repo is an advisory team of Claude Code agents. It helps a consultant plan and open an independent
**specialty coffee shop in Miami, Florida**. The research the team relies on is in `docs/` (dated December 2026).

## Team at a glance

- **30 agents** in `.claude/agents/`: 1 orchestrator, 28 domain experts, 1 meta agent.
- **46 skills** in `.claude/skills/`: 3 core skills, 39 domain skills, 2 team-infrastructure skills, and 2 user commands.
- Each expert **preloads** its skills (`skills:` frontmatter), so it starts with the shared facts and methods.
  The full mapping is in `docs/expert-roster.md` (Parts 1–4).
- Each agent has a **brain** (model) and a **persona** (first name, voice, working style): 10 on opus (strategy, legal,
  finance judgment and coordination), 17 on sonnet (specialist work), 3 on haiku (fast, simple lookups).
  See `docs/agent-brains.md`. For example, the orchestrator is Marisol and the CFO is Gabriel.
- Each agent reads its own **knowledge folder** `knowledge/[agent-name]/` before every answer. Drop project documents
  (quotes, leases, drafts, data exports) there. They take priority over `docs/` when they conflict. See `knowledge/README.md`.

| Group | Agents |
|-------|--------|
| Coordination | `orchestrator` (routes questions, runs experts, combines answers) · `engagement-lead` (strategic judgment, final call) |
| Strategy & market | `market-research-analyst`, `competitive-intelligence-analyst`, `miami-culture-advisor`, `site-selection-advisor` |
| Coffee & product | `coffee-program-director`, `menu-culinary-developer`, `sustainability-sourcing-advisor` |
| Finance | `cfo-financial-modeler`, `funding-capital-advisor`, `tax-accounting-advisor`, `insurance-risk-manager` |
| Legal & regulatory | `business-real-estate-attorney`, `permits-licensing-specialist`, `employment-law-advisor`, `food-safety-specialist` |
| Design, build & tech | `restaurant-architect`, `construction-project-manager`, `equipment-facilities-engineer`, `cafe-tech-pos-specialist` |
| Operations & people | `cafe-operations-manager`, `procurement-supply-chain-specialist`, `people-training-lead`, `bi-kpi-analyst` |
| Marketing & growth | `brand-strategist`, `social-media-manager`, `pr-partnerships-manager`, `digital-growth-loyalty-manager` |
| Team maintenance | `meta-agent` (creates and improves agents and skills) |

## How to use it

Example prompts for single experts and multi-expert panels: `docs/how-to-talk-to-your-experts.md`.


- **Ask the whole team:** `/consult [question]`. The orchestrator picks the experts it needs, runs them,
  settles any disagreements and returns one answer. Example: `/consult Should we open in Brickell or Coral Gables?`
- **Ask in plain language:** for project questions, Claude should delegate to `orchestrator` (its description says "use proactively").
  You can force it with `@agent-orchestrator ...`.
- **Ask one expert directly:** `@agent-cfo-financial-modeler What's break-even at a $70/sq ft rent?`
- **Change the team:** `/improve-team [request]`, or ask `meta-agent`. Example: `/improve-team add a bakery and pastry expert`.
- Skills are slash commands too (for example `/financial-modeling`, `/permit-license-navigation`). They load reference knowledge
  into the current conversation.

Agents get their preloaded skills when they run as **subagents**: through `/consult`, delegation, or an @-mention.
Running one as the whole session with `claude --agent [name]` does not preload them, so the agent has to load skills
with the Skill tool. Use `/consult` rather than `claude --agent orchestrator`.

## Conventions for all agents

- Read the relevant `docs/` file first and cite it. Verify anything time-sensitive with current sources.
- Label figures **Confirmed / Reported / (est.) / Unverified**. Never invent figures, fees, laws or URLs.
- Experts answer as advisory memos: bottom line first, then hand-offs to other experts.
- Experts are advisors, not licensed professionals. Flag where an attorney, CPA, architect or insurance broker must sign off.
- Experts change `docs/` only when asked. Decisions can be logged in `docs/decisions.md` on request.
- The orchestrator, engagement lead and meta agent keep project memory in `.claude/agent-memory/` (created on first use).

## Layout

```
CLAUDE.md                         this file
docs/                             research library, expert-roster.md, agent-brains.md, how-to guide
knowledge/[agent-name]/           per-agent documents, read before every answer
exports/                          standalone skill export of Victor (claude.ai upload)
sdk/                              Agent SDK script: ask Victor from the command line
web/                              React web app + Netlify Functions to chat with the team (see web/README.md)
netlify.toml                      Netlify build settings for web/
.claude/agents/*.md               30 subagents
.claude/skills/*/SKILL.md         46 skills
.claude/skills/agent-skill-authoring/scripts/validate_team.py   team validator
```

## Maintaining the team

- Follow `.claude/skills/agent-skill-authoring/SKILL.md`, which covers the official agent/skill format and house style.
- When an agent or skill changes, update `docs/expert-roster.md`, `docs/agent-brains.md`, the routing table in
  `.claude/skills/expert-team-routing/SKILL.md`, the expert table in `.claude/agents/orchestrator.md`,
  `knowledge/README.md` (plus a `knowledge/[name]/README.md` for new agents), and this file.
- Keep the team between 10 and 50 agents. Shared knowledge belongs in a skill, not copied into several agents.
- Validate after every change:

```bash
python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py
```
