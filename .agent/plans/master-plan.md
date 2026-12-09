# Master Plan Summary — Cognis AI

- **Concept Spec:** [`./cognis-ai-plan.md`](./cognis-ai-plan.md) (original vision, preserved unchanged)
- **Full Research & Production Blueprint:** [`./cognis-production-plan.md`](./cognis-production-plan.md)
- **Live Execution Tracker:** [`./phase-tracker.md`](./phase-tracker.md)

## Phase Index

| Phase | Document | Scope | Key Exit Gate |
|---|---|---|---|
| **0 & 1** | [`phase-0-1-foundation-ingest.md`](./phase-0-1-foundation-ingest.md) | Tooling, `wrangler.jsonc`, D1 migrations, synthetic seed, Web Crypto auth, `Sensis` | Event stored atomically once; duplicate rejected idempotently |
| **2 & 3** | [`phase-2-3-core-nuntis.md`](./phase-2-3-core-nuntis.md) | `Memoris`, `Auguris`, `Arbis`, `Lexis`, `Nuntis`, Zero-PII guard, factual verifier, optional Vectorize RAG | Correct decisions without LLM; fact-checked notifications in feed with fallback chain |
| **4 & 5** | [`phase-4-5-queues-ui.md`](./phase-4-5-queues-ui.md) | Queues + DLQ, `Vigilis` feedback loop, daily Cron cleanup, React + Vite SPA on Workers Static Assets | Outcomes reorder future `Arbis` ranking; interactive Feed + X-Ray UI live |
| **6 & 7** | [`phase-6-7-bench-deploy.md`](./phase-6-7-bench-deploy.md) | `@cloudflare/vitest-plugin` suite, 50-event benchmark CLI, GitHub Actions CI/CD, observability, staging/prod deploy | All 7 KPI targets met; 3 demo scenarios verified end-to-end on $0 Workers Free |
