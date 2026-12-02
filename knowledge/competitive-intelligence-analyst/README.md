# Knowledge folder — Competitive Intelligence Analyst (Camila)

Agent: [`competitive-intelligence-analyst`](../../.claude/agents/competitive-intelligence-analyst.md). This agent reads this folder **before every answer**, and what is here takes
precedence over `docs/` and the agent's skills when they conflict.

## What belongs here
- Competitor menus and price lists (with dates)
- Mystery-shop reports and photos
- Google/Yelp rating snapshots over time
- News of openings, closures and expansions in Miami

## How to add documents
- Prefer Markdown, PDF, CSV or plain text; name files `YYYY-MM-DD-short-topic.ext` (e.g., `2027-01-15-roaster-quote-panther.pdf`).
- Put the **date and source** at the top of notes you write yourself.
- Replace or mark outdated files (`-SUPERSEDED` in the name) instead of leaving conflicting versions.
- Material useful to several agents belongs in `docs/` (shared research) instead; link to it from here if needed.
- **Do not store secrets or sensitive personal data** (passwords, account numbers, SSNs, employees' personal details). This folder is committed to git.
