# Phase 4 & Phase 5 Execution Plan: Queues, Vigilis Feedback & Dashboard UI

## Phase 4: Async Event Pipeline, Vigilis Closed-Loop & Cron Cleanup

### Objectives
- Process production events asynchronously via Cloudflare Queues with DLQ resilience.
- Close the feedback loop so customer reactions (`opened`, `clicked`, `dismissed`) directly shift future `Arbis` action rankings.
- Keep D1 storage cleanly under the 500 MB free limit via daily Cron pruning.

### Files to Create
- `src/agents/vigilis.ts` — Records outcomes idempotently in `outcomes` and atomically updates `action_performance.lift_multiplier` (`clamp(0.5, 1.5, ...)` via Laplace-smoothed engagement formula).
- `src/worker/routes/notifications.ts` — `GET /api/notifications`, `POST /api/notifications/:id/outcome`.
- `src/worker/routes/admin.ts` — `GET /api/admin/metrics`, `GET /api/admin/quotas`, `GET /api/events/:id` (with full `trace_json`).
- Update `src/worker/index.ts`:
  - `queue()` handler for `cognis-events` (`try/catch` per message with explicit `msg.ack()` / `msg.retry()`) and `cognis-events-dlq` (`status = 'dead_letter'`).
  - `scheduled()` Cron handler (`0 0 * * *`) pruning synthetic events/decisions/notifications older than 30 days.
- `tests/vigilis-feedback.test.ts` & `tests/pipeline-e2e.test.ts`.

### Phase 4 Exit Criteria
- Queue batch consumer executes inside `workerd` tests with per-message error isolation.
- Dismissing an offer multiple times lowers its `Arbis` rank on the next identical event (`tests/vigilis-feedback.test.ts` passes).

---

## Phase 5: Interactive Dashboard & Notification Feed (`Workers Static Assets`)

### Objectives
- Deliver a clean, high-clarity React + Vite SPA served statically on the same Worker (`run_worker_first: ["/api/*"]`, zero Worker CPU spent on static asset hits).

### Files to Create
- `vite.config.ts` — React SPA build outputting client assets to `dist/client` (with `/api` dev proxy to `wrangler dev` on `:8787`), served by `wrangler.jsonc` Workers Static Assets.
- `src/ui/index.html`, `src/ui/main.tsx`, `src/ui/App.tsx`, `src/ui/api.ts`.
- `src/ui/components/NotificationFeed.tsx` — Persona selector (Salaried, Student, HNI, Opted-Out), personalized feed cards, source badge (`Gemini` / `Workers AI` / `Template`), live `Open` / `Click` / `Dismiss` buttons.
- `src/ui/components/PipelineXray.tsx` — Expandable 7-stage trace (`Sensis -> Memoris -> Auguris -> Arbis -> Lexis vetoes -> Nuntis Zero-PII prompt & fact check -> Vigilis lift`).
- `src/ui/components/ScenarioLab.tsx` — 1-click triggers for the 3 core scenarios (*Salary Credit*, *Low Balance Before Bill*, *Unusually Large Spend*) plus *Opt-Out*, *Frequency Cap*, and *Duplicate Replay*.
- `src/ui/components/BenchmarkQuotaPanel.tsx` — 50-event evaluation scorecard and live free-tier daily quota meters.

### Phase 5 Exit Criteria
- Navigating all 4 dashboard tabs loads static assets without invoking Worker API routes until actions occur.
- End-to-end 3 demo scenarios work interactively from trigger -> feed -> Vigilis feedback -> X-Ray trace inspection.
