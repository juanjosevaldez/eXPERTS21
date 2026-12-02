#!/usr/bin/env python3
"""Validate the expert team: agents in .claude/agents, skills in .claude/skills.

Run from the repository root:  python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py
Exits non-zero if any error is found.
"""
import os
import re
import sys

try:
    import yaml
except ImportError:  # pragma: no cover
    sys.exit("PyYAML is required: pip install pyyaml")

ROOT = os.getcwd()
AG = os.path.join(ROOT, ".claude", "agents")
SK = os.path.join(ROOT, ".claude", "skills")
ROSTER = os.path.join(ROOT, "docs", "expert-roster.md")
ROUTING = os.path.join(SK, "expert-team-routing", "SKILL.md")
CORE = {"cited-research", "research-library", "advisory-memo"}
COORDINATORS = {"orchestrator"}
COLORS = {"red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"}
AGENT_FIELDS = {"name", "description", "tools", "disallowedTools", "model", "permissionMode", "maxTurns",
                "autoCompactWindow", "skills", "mcpServers", "hooks", "memory", "background", "omitClaudeMd",
                "effort", "isolation", "color", "initialPrompt", "experimental"}
SKILL_FIELDS = {"name", "description", "when_to_use", "argument-hint", "arguments", "disable-model-invocation",
                "user-invocable", "allowed-tools", "disallowed-tools", "model", "effort", "context", "agent",
                "background", "hooks", "paths", "shell", "metadata", "license", "compatibility"}

errors, warnings = [], []


def frontmatter(path):
    text = open(path, encoding="utf-8").read()
    if not text.startswith("---\n"):
        errors.append(f"{path}: opening '---' must be the first line")
        return None, text
    try:
        _, fm, body = text.split("---\n", 2)
        return yaml.safe_load(fm) or {}, body
    except Exception as e:  # noqa: BLE001
        errors.append(f"{path}: YAML does not parse ({e})")
        return None, text


# ---- skills
skills = {}
for d in sorted(os.listdir(SK)):
    p = os.path.join(SK, d, "SKILL.md")
    if not os.path.isfile(p):
        errors.append(f"skill dir {d}: missing SKILL.md")
        continue
    fm, body = frontmatter(p)
    if fm is None:
        continue
    for k in fm:
        if k not in SKILL_FIELDS:
            errors.append(f"skill {d}: unknown field '{k}'")
    name = fm.get("name", d)
    if name != d:
        warnings.append(f"skill {d}: name '{name}' differs from directory")
    if not fm.get("description"):
        errors.append(f"skill {d}: missing description")
    elif len(fm["description"]) + len(fm.get("when_to_use", "") or "") > 1536:
        errors.append(f"skill {d}: description + when_to_use > 1536 chars")
    if len(body.splitlines()) > 500:
        errors.append(f"skill {d}: SKILL.md body over 500 lines")
    skills[name] = fm

# ---- agents
agents = {}
for f in sorted(os.listdir(AG)):
    if not f.endswith(".md"):
        continue
    p = os.path.join(AG, f)
    fm, body = frontmatter(p)
    if fm is None:
        continue
    for k in fm:
        if k not in AGENT_FIELDS:
            errors.append(f"agent {f}: unknown field '{k}'")
    name = fm.get("name")
    if not name or not fm.get("description"):
        errors.append(f"agent {f}: name and description are required")
        continue
    if ":" in name or name.startswith("-") or len(name) > 256:
        errors.append(f"agent {f}: invalid name '{name}'")
    if name in agents:
        errors.append(f"agent {f}: duplicate name '{name}'")
    if fm.get("color") and fm["color"] not in COLORS:
        errors.append(f"agent {name}: invalid color {fm['color']}")
    sk = fm.get("skills") or []
    if len(sk) > 32:
        errors.append(f"agent {name}: more than 32 preloaded skills")
    for s in sk:
        if s not in skills:
            errors.append(f"agent {name}: preloads missing skill '{s}'")
        elif str(skills[s].get("disable-model-invocation", "")).lower() in ("true", "yes", "on", "1"):
            errors.append(f"agent {name}: cannot preload '{s}' (disable-model-invocation)")
    tools = fm.get("tools", "")
    tools = tools if isinstance(tools, list) else [t.strip() for t in str(tools).split(",") if t.strip()]
    if "Agent" in tools and name not in COORDINATORS:
        warnings.append(f"agent {name}: has Agent tool but is not a listed coordinator")
    if not body.strip():
        errors.append(f"agent {name}: empty system prompt")
    model = str(fm.get("model", ""))
    if model not in {"opus", "sonnet", "haiku", "fable", "inherit"} and not model.startswith("claude-"):
        errors.append(f"agent {name}: missing or invalid model '{model}'")
    kreadme = os.path.join(ROOT, "knowledge", name, "README.md")
    if not os.path.isfile(kreadme):
        errors.append(f"agent {name}: missing knowledge/{name}/README.md")
    if f"knowledge/{name}/" not in body:
        errors.append(f"agent {name}: prompt does not tell it to read knowledge/{name}/")
    if "## Your persona" not in body:
        warnings.append(f"agent {name}: no persona section")
    agents[name] = fm

experts = [n for n in agents if n not in COORDINATORS | {"meta-agent"}]
for n in experts:
    missing = CORE - set(agents[n].get("skills") or [])
    if missing:
        errors.append(f"agent {n}: missing core skills {sorted(missing)}")

# ---- skills referenced by context: fork
for s, fm in skills.items():
    if fm.get("context") == "fork" and fm.get("agent") and fm["agent"] not in agents:
        errors.append(f"skill {s}: forks to unknown agent '{fm['agent']}'")

# ---- unused skills
used = {s for a in agents.values() for s in (a.get("skills") or [])}
for s, fm in skills.items():
    if s not in used and fm.get("context") != "fork":
        warnings.append(f"skill {s}: not preloaded by any agent")

# ---- team size
if not 10 <= len(agents) <= 50:
    errors.append(f"team has {len(agents)} agents; expected 10-50")

# ---- routing table and roster mention every agent
if os.path.isfile(ROUTING):
    routing = open(ROUTING, encoding="utf-8").read()
    for n in experts + ["meta-agent"]:
        if n not in routing:
            errors.append(f"routing table does not mention agent '{n}'")
if os.path.isfile(ROSTER):
    roster = open(ROSTER, encoding="utf-8").read()
    for n in agents:
        if f"`{n}`" not in roster:
            warnings.append(f"docs/expert-roster.md does not mention `{n}`")

BRAINS = os.path.join(ROOT, "docs", "agent-brains.md")
if os.path.isfile(BRAINS):
    brains = open(BRAINS, encoding="utf-8").read()
    for n, fm in agents.items():
        if f"`{n}`" not in brains:
            errors.append(f"docs/agent-brains.md does not list `{n}`")
else:
    warnings.append("docs/agent-brains.md is missing")

print(f"agents: {len(agents)}  skills: {len(skills)}  errors: {len(errors)}  warnings: {len(warnings)}")
for e in errors:
    print("ERROR  ", e)
for w in warnings:
    print("WARN   ", w)
sys.exit(1 if errors else 0)
