# Miami Specialty Coffee Shop — Research Index

Background research for opening an independent **specialty coffee shop in Miami, Florida**.
It is written as shared context for the team of expert agents that will be built on top of this repo,
so each file is self-contained and ends with its own sources.

_Research date: December 2026. Figures marked **(est.)** are planning estimates, not quotes —
confirm them with brokers, contractors, accountants and the relevant agencies before committing money._

## Files

| # | Topic | File | One-line takeaway |
|---|-------|------|-------------------|
| 1 | Market | [01-market.md](01-market.md) | Big, growing café market with a strong cafecito culture; third-wave specialty is still a niche that is growing fast. |
| 2 | Target customers | [02-target-customers.md](02-target-customers.md) | Bilingual young professionals, remote workers, and the 28M visitors a year; Latin coffee culture is the anchor. |
| 3 | Competitors | [03-competitors.md](03-competitors.md) | Panther, Per'La, All Day, Vice City Bean and a wave of international brands; ventanitas compete on price and speed. |
| 4 | Startup costs | [04-startup-costs.md](04-startup-costs.md) | Plan for **$250k–$450k** all-in for a 1,000–1,500 sq ft café in a good Miami neighborhood (est.). |
| 5 | Operating costs | [05-operating-costs.md](05-operating-costs.md) | Rent, labor ($15 minimum wage) and insurance are the pressure points; illustrative P&L included. |
| 6 | Permits & licenses | [06-permits-licenses.md](06-permits-licenses.md) | DBPR food-service license + plan review, local Certificate of Use + Business Tax Receipt, FL sales tax, building/fire permits. |
| 7 | Staffing | [07-staffing.md](07-staffing.md) | 8–12 people for a 7-day café; market barista pay is $16–$19/hr + tips; bilingual staff is close to mandatory. |
| 8 | Marketing | [08-marketing.md](08-marketing.md) | Instagram/TikTok-first, neighborhood partnerships, a Miami-specific menu, and a plan for the summer slump. |
| 9 | Risks | [09-risks.md](09-risks.md) | Rent, summer seasonality, hurricanes/insurance, coffee-price volatility and oversaturation are the top five. |

## Key numbers at a glance

| Metric | Value | Source |
|--------|-------|--------|
| Miami-Dade population (Jul 2025) | 2,802,029 | US Census QuickFacts |
| Hispanic or Latino share | 70.6% | US Census QuickFacts |
| Foreign-born share | 54.5% | US Census QuickFacts |
| Median household income | $71,753 | US Census QuickFacts |
| Visitors to Greater Miami (2025) | ~28.3M (record) | GMCVB |
| Visitor spending (2025) | ~$23B | GMCVB |
| Florida minimum wage (since 30 Sep 2026) | $15.00/hr ($11.98 tipped) | Florida law / Lowndes |
| Avg Miami-Dade retail asking rent (Q3 2026) | $50.27/sq ft/yr | Cushman & Wakefield |
| Wynwood F&B rents | ~$60–$75/sq ft/yr (prime streets $100+) | The Real Deal, listings |
| Brickell retail rents | ~$68–$70+/sq ft/yr | Lee & Associates, Bisnow |
| Avg price of a regular hot coffee, Miami (Aug 2025) | $4.18 | Axios Miami |
| Sales tax, Miami-Dade | 7% (6% state + 1% county) | FL DOR / Avalara |

## Expert agents

The full advisory panel (28 agents, one-line job descriptions, 42 shared skills) is in
[expert-roster.md](expert-roster.md). They are implemented as Claude Code subagents and skills in `.claude/`;
see [CLAUDE.md](../CLAUDE.md) for how to use them (for example `/consult [question]`).
Example prompts: [how-to-talk-to-your-experts.md](how-to-talk-to-your-experts.md). Models and personas: [agent-brains.md](agent-brains.md).
Per-agent documents: [`knowledge/`](../knowledge/README.md).

## Suggested agent roles that map to these files

- **Market & customer analyst** → 01, 02, 03
- **Finance / CFO agent** → 04, 05
- **Legal & compliance agent** → 06, 07 (employment law)
- **Operations / HR agent** → 07, 05
- **Marketing & brand agent** → 08, 02
- **Risk officer** → 09 (and cross-checks every other file)

## Open questions for the team

1. Which neighborhood? (Wynwood, Brickell, Coral Gables, Little River/MiMo, Coconut Grove, Miami Beach have very different rent, traffic and tax rules.)
2. Roast in-house, partner with a local roaster, or use a multi-roaster model?
3. Coffee-only, coffee + light food, or coffee + full kitchen? (Drives build-out cost, permits and staffing.)
4. Alcohol (beer/wine) or not? (Adds a license, extra taxes and a later evening trade.)
5. Budget ceiling and how much is owner equity vs. SBA loan.
