# Knowledge folder — Market & Customer Research Analyst (Diego)

Agent: [`market-research-analyst`](../../.claude/agents/market-research-analyst.md). This agent reads this folder **before every answer**, and what is here takes
precedence over `docs/` and the agent's skills when they conflict.

## What belongs here
- Survey results and intercept-interview notes
- Census, GMCVB tourism and mobility (e.g., Placer.ai) exports
- Industry reports (SCA, NCA, Toast/Square trend reports)
- Pop-up sales data and customer feedback

## How to add documents
- Prefer Markdown, PDF, CSV or plain text; name files `YYYY-MM-DD-short-topic.ext` (e.g., `2027-01-15-roaster-quote-panther.pdf`).
- Put the **date and source** at the top of notes you write yourself.
- Replace or mark outdated files (`-SUPERSEDED` in the name) instead of leaving conflicting versions.
- Material useful to several agents belongs in `docs/` (shared research) instead; link to it from here if needed.
- **Do not store secrets or sensitive personal data** (passwords, account numbers, SSNs, employees' personal details). This folder is committed to git.
