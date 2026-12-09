# Phase 0 & Phase 1 Execution Plan: Foundation, D1 Schema & Sensis Ingestion

## Phase 0: Project Setup, Tooling & Environment Isolation

### Objectives
- Scaffold TypeScript + Cloudflare Workers + Hono workspace inside `D:\cognis-multi-agent` with zero paid dependencies.
- Isolate `local`, `staging`, and `production` resources cleanly in `wrangler.jsonc`.

### Files to Create
- `package.json` — `hono`, `zod` (`>=4.5.0`), `react`, `react-dom`; devDeps `wrangler`, `@cloudflare/vite-plugin`, `@cloudflare/vitest-plugin`, `vitest`, `typescript`, `@vitejs/plugin-react`, `tsx`.
- `tsconfig.json` — Strict TS (`strict: true`, `noUncheckedIndexedAccess: true`).
- `wrangler.jsonc`:
  - `compatibility_date: "2026-12-09"`, `compatibility_flags: ["nodejs_compat"]`.
  - `assets`: `{ "directory": "./dist/client", "binding": "ASSETS", "not_found_handling": "single-page-application", "run_worker_first": ["/api/*"] }`.
  - `observability`: `{ "enabled": true, "logs": { "enabled": true, "head_sampling_rate": 1 }, "traces": { "enabled": true, "head_sampling_rate": 0.1 } }`.
  - `queues`: producer `EVENTS_QUEUE -> cognis-events`; consumer `cognis-events` (`max_batch_size: 2`, `max_batch_timeout: 2`, `max_retries: 3`, `dead_letter_queue: "cognis-events-dlq"`); DLQ consumer `cognis-events-dlq` (`max_batch_size: 5`).
  - `triggers`: `{ "crons": ["0 0 * * *"] }`.
  - Separate `[env.staging]` and `[env.production]` D1 and Queue definitions.
- `vitest.config.ts` — Configured with `@cloudflare/vitest-plugin` (`cloudflareTest`).
- `.dev.vars.example` — `LLM_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://127.0.0.1:11434`, `GEMINI_API_KEY=`, `INGEST_API_KEY=dev-ingest-key`, `ADMIN_TOKEN=dev-admin-key`, `ENABLE_RAG=false`.
- `.gitignore` — Ignore `node_modules/`, `dist/`, `.wrangler/`, `.dev.vars`, `benchmarks/latest-report.json`.

### Phase 0 Exit Criteria
- `npx wrangler types` generates `worker-configuration.d.ts` cleanly.
- `npx tsc --noEmit` exits `0`.
- Minimal Worker + Hono `/api/health` endpoint passes a `workerd` Vitest test.

---

## Phase 1: D1 Schema, Synthetic Seed & Sensis Ingestion

### Objectives
- Provision relational schema with exact integer minor currency units and covering indexes.
- Seed synthetic customer personas, 30-day transaction histories, and policy documents deterministically.
- Implement `Sensis` ingestion with atomic deduplication and constant-time Bearer auth.

### Files to Create
- `migrations/0001_init.sql` (`customers`, `transactions`, `events`, `decisions`, `notifications`, `outcomes` + indexes).
- `migrations/0002_vigilis_quotas_rag.sql` (`action_performance`, `quota_usage`, `policy_docs`).
- `src/shared/types.ts` — Shared Zod schemas & TypeScript domain contracts.
- `src/data/seed.ts` — Deterministic seeded PRNG synthetic dataset (`salaried`, `student`, `sme`, `hni`, `opted_out`, `near_cap`, multilingual `en`/`hi`/`ta`).
- `src/worker/middleware/auth.ts` — `crypto.subtle.timingSafeEqual` over SHA-256 digests of Bearer tokens.
- `src/worker/middleware/observability.ts` — Request trace ID + structured JSON logging (`console.log(JSON.stringify({...}))`).
- `src/agents/sensis.ts` — Zod payload validation + `INSERT INTO events ... ON CONFLICT(idempotency_key) DO NOTHING RETURNING id`.
- `src/worker/routes/events.ts`, `customers.ts`, `scenarios.ts`, `src/worker/index.ts`.
- `tests/sensis-memoris.test.ts`.

### Phase 1 Exit Criteria
- `npx wrangler d1 migrations apply cognis-db --local` succeeds cleanly.
- `POST /api/events` rejects unauthorized calls (`401`), accepts valid events (`202` async or `200` with `?sync=true`), and safely deduplicates identical `idempotency_key` replays without throwing or writing duplicate rows.
