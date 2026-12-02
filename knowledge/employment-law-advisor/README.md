# Knowledge folder — Employment Law & HR Compliance Advisor (Ricardo)

Agent: [`employment-law-advisor`](../../.claude/agents/employment-law-advisor.md). This agent reads this folder **before every answer**, and what is here takes
precedence over `docs/` and the agent's skills when they conflict.

## What belongs here
- Employee handbook drafts and policies
- DOL and Florida wage notices
- Tip-pool policy documents
- Legal updates on minimum wage, E-Verify and child labor

## How to add documents
- Prefer Markdown, PDF, CSV or plain text; name files `YYYY-MM-DD-short-topic.ext` (e.g., `2027-01-15-roaster-quote-panther.pdf`).
- Put the **date and source** at the top of notes you write yourself.
- Replace or mark outdated files (`-SUPERSEDED` in the name) instead of leaving conflicting versions.
- Material useful to several agents belongs in `docs/` (shared research) instead; link to it from here if needed.
- **Do not store secrets or sensitive personal data** (passwords, account numbers, SSNs, employees' personal details). This folder is committed to git.
