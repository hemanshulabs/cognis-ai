---
description: Enforces mandatory .agent/ discovery and onboarding before any agent or subagent executes tasks in this repository.
trigger: always_on
---

# Rule 00: Mandatory First-Step Agent Onboarding

## Required Startup Protocol
Every coding, planning, reviewing, or QA agent starting work in this workspace **MUST**:
1. Read `.agent/README.md` to understand the project structure and fixed 7-agent pipeline.
2. Read `.agent/plans/phase-tracker.md` to verify the active phase, completed milestones, and open decisions.
3. Read `.agent/architecture/` documents relevant to the target subsystem before editing code.
4. Confirm alignment with `.agent/rules/01-free-tier-guardrails.md`, `02-architecture-and-pii.md`, and `03-coding-and-testing.md`.

## Multi-Agent Delegation Rule
- When spawning any subagent or background worker, **always** include in its prompt:
  `"First read .agent/README.md, .agent/plans/phase-tracker.md, .agent/rules/*, and your role file in .agent/agents/ before doing any work."`
- Never let a spawned agent guess requirements from memory when the specification exists in `.agent/` or `.agent/plans/cognis-production-plan.md`.

## Source-of-Truth Hierarchy
1. `.agent/plans/cognis-ai-plan.md` — Original master concept (do **not** modify or delete).
2. `.agent/plans/cognis-production-plan.md` — Full production and free-tier architecture specification.
3. `.agent/plans/phase-tracker.md` — Live execution state across sessions.
4. `.agent/architecture/*.md` — Detailed implementation contracts.
