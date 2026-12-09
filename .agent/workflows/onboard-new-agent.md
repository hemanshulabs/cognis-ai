# Workflow: Onboard Any Newly Spawned Agent

Execute this workflow as the **first step** whenever a new agent session or subagent starts in `D:\cognis-multi-agent`.

1. **Read Onboarding Hub:** Open `.agent/README.md` and note the 7-agent pipeline (`Sensis -> Memoris -> Auguris -> Arbis -> Lexis -> Nuntis -> Vigilis`).
2. **Check Live State:** Open `.agent/plans/phase-tracker.md` to confirm which phase is active, which files already exist, and what open questions remain.
3. **Load Hard Guardrails:** Read all files under `.agent/rules/`:
   - `00-onboarding-first.md`
   - `01-free-tier-guardrails.md` ($0 / no card / 10 ms CPU / quota caps)
   - `02-architecture-and-pii.md` (Zero-PII / Lexis veto / factual verifier)
   - `03-coding-and-testing.md` (TS / Hono / D1 / `workerd` Vitest / build restriction)
4. **Load Role & Domain Specs:**
   - Read the matching role charter in `.agent/agents/`.
   - Read the relevant `.agent/architecture/*.md` and `.agent/plans/phase-*.md` files for the assigned work.
5. **Inspect Workspace Files:** Check current directory contents before planning edits so you never duplicate or overwrite existing assets (`.agent/plans/cognis-ai-plan.md` must never be modified).
