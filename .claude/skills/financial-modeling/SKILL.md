---
name: financial-modeling
description: "Build startup budgets, monthly P&L, break-even, cash runway and scenario models for the café. Use for any 'can we afford it / will it make money' question."
metadata:
  roster-id: S10
---

# Financial modeling

## Base model (from `docs/05-operating-costs.md`, est.)
1,200 sq ft, 7 days, 220 tx/day × $9.50 → **$62,700/month** sales.
| Line | % sales |
|------|--------|
| COGS | 29% |
| Labor incl. burden | 32% |
| Occupancy (rent + NNN ≈ $8.3k) | 13% |
| Utilities | 3.5% |
| Card fees | 3% |
| Insurance | 1.6% |
| Marketing | 3% |
| Software, R&M, accounting, other | 4.5% |
| **EBITDA** | **~10%** |
Break-even ≈ **170–185 tx/day**. Summer month at 160 tx/day ≈ breakeven/loss.

## Method
1. Drivers, not totals: transactions/day by daypart × average ticket × days; seasonality index by month (winter > 1.0, summer < 1.0).
2. Variable costs as % of sales (COGS, card fees, delivery commissions); semi-fixed labor by schedule; fixed occupancy and overhead.
3. 36-month monthly model: P&L, cash flow (include loan payments, owner pay, capex, opening ramp of 3–6 months), runway.
4. Scenarios: base / downside (−20% traffic, +10% rent, +15% coffee) / upside. Sensitivity on traffic, ticket, rent, wage.
5. Report: break-even tx/day, months to cash-flow positive, peak cash need, payback period, DSCR if debt.

Show formulas/assumptions so others can audit. Use Python (Bash) for calculations when available; round sensibly.
