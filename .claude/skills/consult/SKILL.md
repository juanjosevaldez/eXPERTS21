---
name: consult
description: "Ask the expert team a question: the orchestrator picks the right experts, has them work together and returns one combined answer."
argument-hint: "[question]"
context: fork
agent: orchestrator
---

Question for the Miami specialty coffee shop expert team:

$ARGUMENTS

Run the full orchestration process: classify the question, choose the smallest panel of experts that covers it (use the expert-team-routing skill), brief them, run independent experts in parallel, reconcile their outputs and return one combined answer in the cross-agent-synthesis format, with sources and open questions for the consultant.
