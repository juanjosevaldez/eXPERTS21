# How to Talk to Your Experts

There are three ways to ask the expert team for the Miami specialty coffee shop a question:

| You want… | Use | What happens |
|-----------|-----|--------------|
| One answer from the whole team | `/consult [question]` | The **orchestrator** chooses the experts, runs them (in parallel where it can), settles disagreements and returns one combined answer |
| One specialist's view | `@agent-[name] [question]` | Only that expert answers, as a short advisory memo |
| To change the team itself | `/improve-team [request]` | The **meta agent** creates or improves agents and skills |

Type these in a Claude Code session opened in this repository. The full list of agents is in [`CLAUDE.md`](../CLAUDE.md) and [`expert-roster.md`](expert-roster.md).

---

## 1. Ask the whole team (orchestrator)

Start your message with `/consult`, then the question:

```
/consult Should we open our first café in Brickell or Coral Gables?
```

The orchestrator reads `docs/` and uses its routing table to choose the smallest group of experts that covers the question. It briefs each one and has them answer each other's open questions. You get back one answer with a recommendation, the numbers behind it, trade-offs and disagreements, risks, next steps, the experts consulted, sources, and open questions for you.

You can also ask in plain language and name the orchestrator. This works because its description tells Claude to delegate project questions to it:

```
Use the orchestrator to work out how much money we need to raise.
```

### Example prompts that bring several experts together

Each example below names the experts the orchestrator will **probably** bring in. It decides for itself and may add or drop experts.

**1. Lease decision (finance, legal, permits and risk)**

```
/consult We found a 1,300 sq ft second-generation café space in Wynwood at $68/sq ft NNN
(plus about $18/sq ft in charges), 5-year term, landlord offers 2 months free rent and
$20/sq ft in TI. Should we sign it? If yes, what should we negotiate first?
```

Likely panel: `site-selection-advisor`, `cfo-financial-modeler`, `business-real-estate-attorney`, `permits-licensing-specialist` and `insurance-risk-manager`, with `engagement-lead` making the final go/no-go call.

**2. Defining the concept (market, culture, brand and product)**

```
/consult Define our concept: who exactly is our customer, how do we stand apart from Panther,
Vice City Bean and the ventanitas, what should the signature menu be, and what price points
make sense? Give us 2–3 name ideas that work in English and Spanish.
```

Likely panel: `market-research-analyst`, `competitive-intelligence-analyst`, `miami-culture-advisor`, `brand-strategist`, `coffee-program-director` and `menu-culinary-developer`.

**3. Funding and budget (finance, build-out and equipment)**

```
/consult Build our startup budget and funding plan for a 1,200 sq ft coffee-and-pastry café
with no full kitchen. How much should we raise in total, how much should be owner equity vs.
an SBA loan vs. equipment financing, and how many months of reserve do we need to survive
the first summer?
```

Likely panel: `cfo-financial-modeler`, `funding-capital-advisor`, `construction-project-manager`, `equipment-facilities-engineer` and `tax-accounting-advisor`.

**4. Opening plan (operations, people, compliance and marketing)**

```
/consult Assume we sign a lease on February 1. Give us a week-by-week plan to opening day:
permits and inspections, build-out, hiring and training, suppliers, and pre-opening marketing.
Highlight the critical path and what could delay us, including hurricane season if we slip.
```

Likely panel: `cafe-operations-manager`, `permits-licensing-specialist`, `construction-project-manager`, `people-training-lead`, `food-safety-specialist`, `procurement-supply-chain-specialist`, `social-media-manager` and `pr-partnerships-manager`.

**Bonus: surviving the summer slump**

```
/consult It's our first May. Sales are 25% below our winter average. What should we do in
June–September to protect cash and keep regulars coming back?
```

Likely panel: `cfo-financial-modeler`, `bi-kpi-analyst`, `digital-growth-loyalty-manager`, `pr-partnerships-manager` and `cafe-operations-manager`.

### Tips for better team answers

- **Give the facts you have:** address or neighborhood, size, rent, budget, dates, and whether you'll serve food or alcohol. Experts mark anything they had to assume as **(est.)**.
- **Say what decision you're making.** "Should we sign?" gets a sharper answer than "Tell me about leases."
- **Set the format and length** when it matters, for example "under 300 words" or "as a table".
- **Follow up in the same conversation**, for example "Re-run that with rent at $55/sq ft." The orchestrator remembers decisions in its project memory.
- **Ask for a saved write-up** if you want one, for example "…and save the result to `docs/decisions.md`." Experts don't edit `docs/` unless asked.

---

## 2. Ask one specific expert

Use an @-mention with the agent's name. In the typeahead you can type `@` and pick the agent, or type the mention in full:

```
@agent-cfo-financial-modeler What is our break-even in transactions per day if rent is $70/sq ft
instead of $65, and the average ticket is $9?
```

More examples:

```
@agent-permits-licensing-specialist We're looking at an address in Coral Gables. Which permits
and licenses do we need, in what order, and how long will it take?
```

```
@agent-coffee-program-director Compare partnering with a Miami roaster against roasting in-house
in year one: cost, quality, risk.
```

```
@agent-employment-law-advisor Can our shift leads share in the tip pool? We pay baristas $16/hr.
```

```
@agent-miami-culture-advisor Review this menu draft for cultural fit and give me Spanish
translations: [paste menu]
```

You can also name the expert in plain language. Claude will usually delegate, but an @-mention is guaranteed:

```
Ask the brand strategist for five name ideas.
```

**When to use one expert vs. the team:** use one expert for a question that sits clearly inside one role, such as a calculation, a checklist or a translation. Use `/consult` when the answer affects money, legal commitments, timing or the brand at once. An expert's memo ends with **Hand-offs**, which are questions it thinks other experts should answer. If you see important ones, re-ask through `/consult`.

### Expert names for @-mentions

| Area | Agents |
|------|--------|
| Coordination | `orchestrator`, `engagement-lead` |
| Strategy & market | `market-research-analyst`, `competitive-intelligence-analyst`, `miami-culture-advisor`, `site-selection-advisor` |
| Coffee & product | `coffee-program-director`, `menu-culinary-developer`, `sustainability-sourcing-advisor` |
| Finance | `cfo-financial-modeler`, `funding-capital-advisor`, `tax-accounting-advisor`, `insurance-risk-manager` |
| Legal & regulatory | `business-real-estate-attorney`, `permits-licensing-specialist`, `employment-law-advisor`, `food-safety-specialist` |
| Design, build & tech | `restaurant-architect`, `construction-project-manager`, `equipment-facilities-engineer`, `cafe-tech-pos-specialist` |
| Operations & people | `cafe-operations-manager`, `procurement-supply-chain-specialist`, `people-training-lead`, `bi-kpi-analyst` |
| Marketing & growth | `brand-strategist`, `social-media-manager`, `pr-partnerships-manager`, `digital-growth-loyalty-manager` |
| Team maintenance | `meta-agent` |

---

## 3. Change the team

```
/improve-team Add a bakery & pastry sourcing expert and give the menu developer access to its skill.
```

```
/improve-team The permits specialist should know the Miami Beach sidewalk café rules. Update its skill.
```

The meta agent edits `.claude/agents/` and `.claude/skills/`, keeps `docs/expert-roster.md`, the routing table and `CLAUDE.md` in sync, and runs the team validator. It doesn't commit or push unless you ask.

---

## Outside Claude Code

- **Web app:** `web/` is a browser chat with every expert plus **Ask the whole team**, run through the orchestrator.
  Deploy it to Netlify with your API key as an environment variable. See `web/README.md`.
- **Command line, via the Claude Agent SDK:** `sdk/ask-victor.mjs` asks Victor (the real estate advisor) one question.
  You need an Anthropic API key. See `sdk/README.md`.
- **claude.ai:** upload `exports/victor-real-estate-advisor.zip` under Customize > Skills. See `exports/README.md`.

## Good to know

- **Give an expert your documents:** put them in `knowledge/[agent-name]/`, for example a roaster quote in
  `knowledge/coffee-program-director/`. The agent reads its folder before every answer.
- **Experts have names.** Answers are signed, for example "— Gabriel, CFO / Financial Modeler". See `docs/agent-brains.md`.

- **Use `/consult` or @-mentions rather than `claude --agent [name]`.** Experts get their preloaded skills when they run as subagents.
- **Experts are advisors, not licensed professionals.** Get an attorney, CPA, architect or insurance broker to sign off on binding decisions.
- **Research is dated December 2026.** Experts verify time-sensitive facts on the web when they can. If web access is unavailable, figures they couldn't check are marked unverified.
