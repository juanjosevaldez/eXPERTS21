# Knowledge folder — Business & Real Estate Attorney (Alejandro)

Agent: [`business-real-estate-attorney`](../../.claude/agents/business-real-estate-attorney.md). This agent reads this folder **before every answer**, and what is here takes
precedence over `docs/` and the agent's skills when they conflict.

## What belongs here
- Lease drafts, LOIs and redlines
- Contracts (roaster, contractor, equipment, investor)
- Entity documents and operating agreements
- Attorney correspondence and legal opinions

## How to add documents
- Prefer Markdown, PDF, CSV or plain text; name files `YYYY-MM-DD-short-topic.ext` (e.g., `2027-01-15-roaster-quote-panther.pdf`).
- Put the **date and source** at the top of notes you write yourself.
- Replace or mark outdated files (`-SUPERSEDED` in the name) instead of leaving conflicting versions.
- Material useful to several agents belongs in `docs/` (shared research) instead; link to it from here if needed.
- **Do not store secrets or sensitive personal data** (passwords, account numbers, SSNs, employees' personal details). This folder is committed to git.
