# Phase 6 & Phase 7 Execution Plan: Benchmarks, CI/CD & Production Deploy

## Phase 6: 50-Event Benchmark Suite & Quality Gates

### Objectives
- Prove compliance, factuality, decision accuracy, latency, and fallback resilience with one reproducible command (`npm run benchmark`).

### Files to Create
- `src/data/benchmark-events.ts` — 50 labeled synthetic events with expected `action`, `lexisResult`, `mustContainFacts`, and `mustExcludePii` assertions (including opt-outs, frequency caps, quiet hours, duplicates, multilingual cases, and 3 headline banking scenarios).
- `scripts/run-benchmark.ts` — CLI runner supporting:
  - `--target local|staging`
  - `--mode template|live`
  - `--pace-rpm 12` (respects Gemini Free Tier's 15 RPM limit during live runs)
  - Outputs `benchmarks/latest-report.json` + Markdown comparison summary for manual 1–5 message quality scoring vs. generic baseline.

### Phase 6 Exit Criteria (Target KPIs from `./cognis-ai-plan.md`)
- Compliance violations: `0`
- Factual errors in sent messages: `0`
- Decision accuracy: `>= 85%`
- p95 event-to-notification latency: `< 5,000 ms`
- LLM calls per notification: `<= 1.0`
- Fallback rate (live paced run): `< 10%`
- Message quality (manual 1–5 vs. generic baseline): `>= 4.0`

---

## Phase 7: CI/CD, Observability, Security Hardening & Free-Tier Deployment

### Objectives
- Automate quality checks in GitHub Actions ($0) and isolate staging vs. production deployments on Cloudflare Workers Free ($0).

### Files to Create
- `.github/workflows/ci.yml`:
  - Trigger: `pull_request`, `push`
  - Steps: `npm ci` -> `npx wrangler types` -> `npx tsc --noEmit` -> lint -> `npx vitest run` (uses `template` mode = `$0` remote API calls) -> `npx wrangler deploy --dry-run --env staging`.
- `.github/workflows/deploy.yml`:
  - `develop` branch -> `wrangler d1 migrations apply cognis-db-staging --remote --env staging` + `wrangler deploy --env staging`
  - `main` branch -> `wrangler d1 migrations apply cognis-db-prod --remote --env production` + `wrangler deploy --env production`
  - Uses GitHub Encrypted Secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
- Set runtime secrets once via `npx wrangler secret put <NAME> --env <staging|production>` (`GEMINI_API_KEY`, `INGEST_API_KEY`, `ADMIN_TOKEN`).

### Pre-Demo & Day-2 Operations Checklist
1. Verify Cloudflare dashboard remains on **Workers Free** with zero billing card attached.
2. Check `GET /api/admin/quotas` confirms fresh daily headroom (`< 10%` consumed before demo).
3. Run `POST /api/scenarios/seed` on staging/prod, verify all 3 headline scenarios end-to-end, verify fallback drill, and record a backup demo video.
4. Keep `npx wrangler rollback --env production` verified in case an emergency Worker revert is required.
