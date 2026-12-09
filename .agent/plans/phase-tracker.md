# Phase Tracker (Live Project State Machine)

> **Agent Rule:** Update this file at the start (`IN_PROGRESS`) and completion (`DONE`) of every phase so any newly spawned coding agent immediately knows current state, blockers, and next steps.

---

## Current Status Snapshot
- **Active Phase:** Phase 0 Complete — Ready for Phase 1 (`Schema, Synthetic Seed & Sensis Ingestion`)
- **Repository:** `https://github.com/hemanshulabs/cognis-ai` (Public / MIT License — unlimited free GitHub Actions CI/CD)
- **Workspace Root:** `D:\cognis-multi-agent`
- **Core Specs:** `.agent/plans/cognis-ai-plan.md` (concept), `.agent/plans/cognis-production-plan.md` (full blueprint), `.agent/` (control center)

---

## Milestone Ledger

| Phase | Title | Status | Done When | Notes |
|---|---|---|---|---|
| **Pre** | `.agent/` Control Center & Production Blueprint | `DONE` | All MD specs consolidated inside `.agent/`; root MD duplicates removed | Preserves `cognis-ai-plan.md` inside `.agent/plans/` |
| **Phase 0** | Foundation, `wrangler.jsonc`, Types & Env Isolation | `DONE` | `wrangler types`, `tsc` (4 targets), `eslint`, D1 local migrations & `workerd` Vitest pass | Offline `remoteBindings: false` verified |
| **Phase 1** | D1 Schema, Synthetic Seed & `Sensis` Ingestion | `PENDING` | Migrations apply locally; `POST /api/events` deduplicates atomically; Bearer auth passes | Zero-PII synthetic fixtures |
| **Phase 2** | Deterministic Core (`Memoris -> Auguris -> Arbis -> Lexis`) | `PENDING` | Unit & `workerd` tests verify scoring, consent/cap/quiet-hour vetoes & `NO_SEND` without LLM | `< 1.5 ms` CPU budget |
| **Phase 3** | `Nuntis`, Zero-PII Guard, Factual Verifier & RAG | `PENDING` | `generateMessage()` works across Gemini/Workers AI/Ollama/Templates + fact-check rejects drift | Vectorize + D1 fallback |
| **Phase 4** | Async Queues (+ DLQ), `Vigilis` Feedback & Daily Cron | `PENDING` | Queue consumer processes batches; `POST /api/notifications/:id/outcome` shifts future `Arbis` ranks | `max_batch_size: 2` |
| **Phase 5** | React + Vite Dashboard (`Workers Static Assets`) | `PENDING` | Feed, Pipeline X-Ray, 3-Scenario Lab & Quota gauges work with `run_worker_first: ["/api/*"]` | Static hits bypass Worker CPU |
| **Phase 6** | Runtime Tests & 50-Event Benchmark Suite | `PENDING` | Single command `npm run benchmark` evaluates 50 events hitting all 7 KPI targets | Paced `--pace-rpm 12` mode |
| **Phase 7** | CI/CD, Observability, Staging & Production Deploy | `PENDING` | GitHub Actions CI green; staging & production live on $0 Free tier; 3 scenarios verified | Backup demo video recorded |

---

## Open Decisions Pending User Confirmation
1. **Frontend UI:** React + TypeScript + Vite SPA via Workers Static Assets (recommended) vs. minimal vanilla HTML/JS?
2. **Vectorize RAG Timing:** Enable in Phase 3 (with `ENABLE_RAG` flag + D1 fallback) vs. defer to Phase 6?
3. **CLI Standard:** Project-local Wrangler v4 (`wrangler.jsonc`) vs. `cf` CLI (`cloudflare.config.ts`)?
4. **GitHub Visibility & Auth:** Public repo (unlimited free CI) vs. private repo (2,000 free CI min/mo), and lightweight Bearer token + demo persona switcher confirmation?
