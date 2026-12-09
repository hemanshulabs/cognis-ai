# Workflow: Implement a Project Phase (0–7)

Follow this loop when executing any phase from `.agent/plans/`.

1. **Onboard:** Complete `.agent/workflows/onboard-new-agent.md`.
2. **Claim Phase:** Update `.agent/plans/phase-tracker.md` setting the target phase status to `IN_PROGRESS`.
3. **Verify Prerequisites:** Confirm previous phase exit criteria and check if any open decision blocks this phase.
4. **Implement Cleanly:**
   - Follow `.agent/skills/cognis-pipeline-dev/SKILL.md` and `.agent/skills/cognis-free-tier-audit/SKILL.md`.
   - Regenerate binding types via `npx wrangler types` if `wrangler.jsonc` changed.
5. **Test in Workers Runtime:** Run `npx tsc --noEmit` and `npx vitest run` (`@cloudflare/vitest-plugin`).
6. **Update Tracker:** Mark completed phase as `DONE` in `.agent/plans/phase-tracker.md` and note any new tests or verified results.
