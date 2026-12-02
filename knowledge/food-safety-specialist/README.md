# Knowledge folder — Food Safety & Health Compliance Specialist (Nina)

Agent: [`food-safety-specialist`](../../.claude/agents/food-safety-specialist.md). This agent reads this folder **before every answer**, and what is here takes
precedence over `docs/` and the agent's skills when they conflict.

## What belongs here
- DBPR inspection reports and guidance
- Temperature and cleaning logs
- Certificates (food manager, food handler)
- Pest-control and equipment-cleaning records

## How to add documents
- Prefer Markdown, PDF, CSV or plain text; name files `YYYY-MM-DD-short-topic.ext` (e.g., `2027-01-15-roaster-quote-panther.pdf`).
- Put the **date and source** at the top of notes you write yourself.
- Replace or mark outdated files (`-SUPERSEDED` in the name) instead of leaving conflicting versions.
- Material useful to several agents belongs in `docs/` (shared research) instead; link to it from here if needed.
- **Do not store secrets or sensitive personal data** (passwords, account numbers, SSNs, employees' personal details). This folder is committed to git.
