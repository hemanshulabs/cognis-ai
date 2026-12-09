---
name: cognis-onboarding
description: Mandatory startup procedure for any newly spawned coding, planning, reviewing, or QA agent entering the Cognis AI workspace. Use as the first step before planning, editing, or executing commands.
---

# Cognis Agent Onboarding Skill

Execute this onboarding sequence before touching any source file or proposing changes.

## Steps
1. Read [`.agent/README.md`](../../README.md) for the directory layout and 7-agent pipeline overview.
2. Read [`.agent/plans/phase-tracker.md`](../../plans/phase-tracker.md) to determine the active build phase and pending open decisions.
3. Read all rules in [`.agent/rules/`](../../rules/) (`00-onboarding-first.md`, `01-free-tier-guardrails.md`, `02-architecture-and-pii.md`, `03-coding-and-testing.md`).
4. Read the architecture file(s) matching your assignment in [`.agent/architecture/`](../../architecture/).
5. If assigned a specialized role, read your matching charter in [`.agent/agents/`](../../agents/).

## Validation
Confirm you can state:
- Which phase is currently `IN_PROGRESS` or next `PENDING`.
- Which services are strictly forbidden ($0 zero-card rule).
- Where PII stripping (`Nuntis`) and compliance vetoes (`Lexis`) happen.
