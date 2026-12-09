# Workflow: Zero-Cost Pre-Deployment Verification

Run before deploying to `--env staging` or `--env production`:

1. **Free-Tier Audit:** Verify `.agent/skills/cognis-free-tier-audit/SKILL.md` (no R2, no AI Gateway Guardrails, `max_batch_size <= 2`, `run_worker_first: ["/api/*"]`, `observability` sampling configured).
2. **Type & Binding Sync:** Run `npx wrangler types` and `npx tsc --noEmit`.
3. **Runtime Tests:** Run `npx vitest run` inside `workerd` (template/mocked LLM mode -> `$0` API burn).
4. **Dry-Run Bundle:** Run `npx wrangler deploy --dry-run --env <staging|production>` (full builds execute in CI or on explicit user request).
5. **Secrets Check:** Verify `GEMINI_API_KEY`, `INGEST_API_KEY`, and `ADMIN_TOKEN` are set via `wrangler secret` (never committed to `wrangler.jsonc` or git).
6. **Remote Migrations:** Apply `npx wrangler d1 migrations apply <db-name> --remote --env <staging|production>` before deploying updated Worker code.
7. **Post-Deploy Smoke Test:** Seed synthetic data, verify the 3 core scenarios (*Salary Credit*, *Low Balance Before Bill*, *Unusually Large Spend*), and check `GET /api/admin/quotas`.
