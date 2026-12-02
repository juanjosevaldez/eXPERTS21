---
name: improve-team
description: "Create a new expert agent or skill, or improve existing ones, using the meta agent."
argument-hint: "[what to create or improve]"
context: fork
agent: meta-agent
disable-model-invocation: true
---

Team change request:

$ARGUMENTS

Follow the agent-skill-authoring skill: inspect the current agents in .claude/agents and skills in .claude/skills, make the smallest correct change, update docs/expert-roster.md, the expert-team-routing table and CLAUDE.md where needed, run the validator script, and report exactly what was created or changed.
