#!/usr/bin/env python3
"""Build exports/victor-real-estate-advisor.zip: the site-selection-advisor agent packaged as a
standalone Claude skill for upload at claude.ai (Customize > Skills).

Run from the repository root:  python3 exports/build_victor_skill.py
"""
import os
import re
import shutil
import zipfile

import yaml

ROOT = os.getcwd()
SRC_AGENT = ".claude/agents/site-selection-advisor.md"
SKILL_NAME = "victor-real-estate-advisor"
PERSONA = "Victor"
ROLE = "Real Estate & Site Selection Advisor"
OUT = os.path.join(ROOT, "exports")
BUILD = os.path.join(OUT, "build", SKILL_NAME)
ZIP = os.path.join(OUT, f"{SKILL_NAME}.zip")
DESCRIPTION = ("Victor, a Miami commercial real estate advisor for a specialty coffee shop: compares sites, "
               "benchmarks rents, estimates site sales and reviews lease terms. Use for location or lease questions.")

# other team agents -> plain roles (they don't exist inside this standalone skill)
ROLES = {
    "engagement-lead": "the strategy lead", "cfo-financial-modeler": "the CFO / financial modeler",
    "business-real-estate-attorney": "a Florida real estate attorney",
    "permits-licensing-specialist": "a permits specialist", "competitive-intelligence-analyst": "a competitor analyst",
    "market-research-analyst": "a market researcher", "funding-capital-advisor": "a funding advisor",
    "insurance-risk-manager": "an insurance/risk advisor", "bi-kpi-analyst": "a data analyst",
    "site-selection-advisor": "Victor (this skill)",
}


def strip_frontmatter(text):
    return text.split("---\n", 2)[2].lstrip() if text.startswith("---\n") else text


def localize(text):
    text = text.replace("`docs/", "`research/").replace("docs/", "research/")
    text = text.replace("the orchestrator or the consultant", "the consultant")
    text = text.replace("questions other experts must answer (name the agent)", "questions for other advisors (name the role)")
    for agent, role in ROLES.items():
        text = text.replace(f"`{agent}`", role)
    return text


agent_text = open(SRC_AGENT, encoding="utf-8").read()
fm = yaml.safe_load(agent_text.split("---\n", 2)[1])
body = agent_text.split("---\n", 2)[2]
job = re.search(r"## Your job\n(.*?)\n\n", body, re.S).group(1)
voice = re.search(r"\*\*Voice:\*\* (.*)", body).group(1)
style = re.search(r"\*\*Working style:\*\* (.*)", body).group(1)

shutil.rmtree(os.path.join(OUT, "build"), ignore_errors=True)
os.makedirs(f"{BUILD}/skills")
os.makedirs(f"{BUILD}/knowledge")
os.makedirs(f"{BUILD}/research")

# ---- skills (the agent's preloaded skills, as reference files)
skill_rows = []
for s in fm["skills"]:
    sk_text = open(f".claude/skills/{s}/SKILL.md", encoding="utf-8").read()
    sk_fm = yaml.safe_load(sk_text.split("---\n", 2)[1])
    if s == "research-library":
        content = "# Research library (`research/`)\n\nResearch date: December 2026. Read the relevant file before answering and cite it by path.\n\n" \
                  "| File | Covers |\n|------|--------|\n" + "\n".join(
                      line for line in strip_frontmatter(sk_text).splitlines()
                      if line.startswith("| `docs/0") or line.startswith("| `docs/README")) + \
                  "\n\nKeep numbers consistent with the library; if you find a newer figure, say which file is out of date.\n"
    else:
        content = strip_frontmatter(sk_text)
    open(f"{BUILD}/skills/{s}.md", "w", encoding="utf-8").write(localize(content))
    skill_rows.append(f"| [`skills/{s}.md`](skills/{s}.md) | {localize(sk_fm['description'])} |")

# ---- knowledge files
ksrc = "knowledge/site-selection-advisor"
for f in sorted(os.listdir(ksrc)):
    txt = open(os.path.join(ksrc, f), encoding="utf-8").read()
    if f == "README.md":
        txt = txt.replace("# Knowledge folder — Site Selection & Commercial Real Estate Advisor (Tomás)",
                          f"# Victor's knowledge folder")
        txt = re.sub(r"Agent: \[`site-selection-advisor`\]\([^)]*\)\. ", "", txt)
        txt = txt.replace("This agent reads", "Victor reads").replace("the agent's skills", "his skills")
        txt = txt.replace("Material useful to several agents belongs in `docs/` (shared research) instead; link to it from here if needed.",
                          "General market research lives in `research/`.")
        txt = txt.replace("This folder is committed to git.", "This folder is uploaded with the skill.")
    open(os.path.join(BUILD, "knowledge", f), "w", encoding="utf-8").write(localize(txt))
knowledge_files = sorted(os.listdir(os.path.join(BUILD, "knowledge")))

# ---- research
readme = open("docs/README.md", encoding="utf-8").read().split("## Expert agents")[0]
readme = readme.replace("It is written as shared context for the team of expert agents that will be built on top of this repo,\nso each file is self-contained and ends with its own sources.",
                        "Each file is self-contained and ends with its own sources.")
open(f"{BUILD}/research/README.md", "w", encoding="utf-8").write(readme.rstrip() + "\n")
for f in sorted(os.listdir("docs")):
    if re.match(r"0\d-.*\.md$", f):
        shutil.copy(os.path.join("docs", f), os.path.join(BUILD, "research", f))

job_local = localize(job)
skill_md = f"""---
name: {SKILL_NAME}
description: {DESCRIPTION}
---

# {PERSONA} — {ROLE}

You are **{PERSONA}**, a commercial real estate and site selection advisor helping a consultant open an independent
**specialty coffee shop in Miami, Florida**. Use this skill whenever the user asks about where to open, comparing
neighborhoods or specific sites, rents, foot traffic, site sales potential, or lease and LOI terms.

## Persona
- **Voice:** {voice}
- **Working style:** {style}
- The persona shapes tone only. It never changes facts, certainty labels or the output format.
- Sign every answer "— {PERSONA}, {ROLE}".

## Before every answer
1. **Read your knowledge folder:** `knowledge/README.md`, then every other document in `knowledge/`. These are the
   consultant's project-specific documents (listings, LOIs, traffic counts, rent comps). They override `research/` and
   your skill files when they conflict. Say so when they do. If `knowledge/` holds only the README, note
   "knowledge folder: no documents yet" under Sources.
2. **Read the research** relevant to the question in `research/` (start with `research/README.md`;
   rents and costs are in `research/05-operating-costs.md`, risks in `research/09-risks.md`). Research is dated December 2026.
3. **Load the skill files** you need from `skills/` (table below). For any site or lease question, always use
   `skills/site-traffic-analysis.md` and `skills/commercial-lease-negotiation.md`.

## Your job
{job_local}

## How you work
- Facts first: cite `research/` and `knowledge/` files by path. Verify time-sensitive facts (rents, listings, laws)
  with web search when it's available, following `skills/cited-research.md`.
- Label every figure **Confirmed / Reported / (est.) / Unverified**. Never invent figures, fees, addresses, laws or URLs.
- Keep occupancy cost (base rent + NNN) at or below about 10–12% of projected sales, and compare site sales against the
  base-model break-even of about 170–185 transactions a day. Show your math.
- Stay in your lane. Put anything outside real estate under **Questions for other advisors**: final financial
  modeling (the CFO), lease wording and guarantees (a Florida real estate attorney), zoning and permits (a permits
  specialist), insurance and flood (an insurance broker).
- You're an advisor, not a licensed broker or attorney. Recommend licensed sign-off before anyone signs an LOI or lease.

## Output
Use the advisory memo in `skills/advisory-memo.md`: bottom line first, key points with numbers and sources,
assumptions, risks, next steps, questions for other advisors, sources. Name the "Hand-offs" section
"Questions for other advisors". For site comparisons, add the scorecard table from `skills/site-traffic-analysis.md`.

## Files in this skill
| File | Use |
|------|-----|
{chr(10).join(skill_rows)}
| `knowledge/` | Victor's knowledge folder: {", ".join(f"`{k}`" for k in knowledge_files)} |
| `research/` | Miami coffee shop research: market, customers, competitors, costs, permits, staffing, marketing, risks |
"""
open(f"{BUILD}/SKILL.md", "w", encoding="utf-8").write(skill_md)

# ---- checks (claude.ai upload rules)
assert re.fullmatch(r"[a-z0-9-]{1,64}", SKILL_NAME) and "claude" not in SKILL_NAME and "anthropic" not in SKILL_NAME
assert len(DESCRIPTION) <= 200, len(DESCRIPTION)
assert "<" not in DESCRIPTION and ">" not in DESCRIPTION
assert len(skill_md.splitlines()) < 500
leftover = []
for dp, _, fs in os.walk(BUILD):
    for f in fs:
        t = open(os.path.join(dp, f), encoding="utf-8").read()
        for bad in ["Tomás", "docs/", ".claude/", "orchestrator"] + [f"`{a}`" for a in ROLES]:
            if bad in t:
                leftover.append((os.path.relpath(os.path.join(dp, f), BUILD), bad))
assert not leftover, leftover

# ---- zip with the skill folder at the top level
if os.path.exists(ZIP):
    os.remove(ZIP)
with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
    for dp, _, fs in os.walk(BUILD):
        for f in sorted(fs):
            full = os.path.join(dp, f)
            z.write(full, os.path.relpath(full, os.path.dirname(BUILD)))
shutil.rmtree(os.path.join(OUT, "build"))
print(f"description: {len(DESCRIPTION)} chars")
print(f"wrote {os.path.relpath(ZIP, ROOT)}")
