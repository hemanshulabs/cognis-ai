# Cognis AI — Full Production-Grade Free-Tier Project Plan

> Companion production blueprint to [cognis-ai-plan.md](./cognis-ai-plan.md).
> Constraint: **100% covered inside $0 free tiers** across development, testing, CI/CD, hosting, AI inference, observability, and deployment — **no paid subscriptions and no credit card required**.

---

## 1. Executive Summary & Architecture

Cognis AI replaces generic banking alerts with personalized, compliance-vetted, factually verified customer notifications driven by customer profiles, transaction histories, and real-time account events.

The parent orchestrator (**Cognis**) executes a fixed, auditable 7-agent pipeline:

```mermaid
flowchart LR
  E["Bank Event (HTTP / Simulator)"] --> S["1. Sensis (Validate & Atomic Dedup)"]
  S --> Q["Cloudflare Queues (Async Buffer)"]
  Q --> M["2. Memoris (Customer 360 D1 Batch)"]
  M --> A["3. Auguris (Churn, Liquidity & Propensity)"]
  A --> R["4. Arbis (Rank Next Best Actions + Vigilis Lift)"]
  R --> L["5. Lexis (Deterministic Compliance Veto)"]
  L -- "Vetoed: Try Next Ranked Candidate" --> R
  L -- "All Vetoed" --> NS["Audit Record: NO_SEND (0 LLM Calls)"]
  L -- "Approved Action" --> N["6. Nuntis (Zero-PII Prompt + Fact Verifier)"]
  N --> F["In-App Notification Feed (D1 + React UI)"]
  F --> V["7. Vigilis (Track Open / Click / Dismiss)"]
  V -- "Updates Segment Action Lift" --> R
```

### Event Lifecycle Sequence

```mermaid
sequenceDiagram
  autonumber
  participant C as Client / Simulator
  participant API as Hono Worker (/api/events)
  participant D1 as Cloudflare D1
  participant Q as Cloudflare Queues
  participant P as Queue Consumer (Cognis)
  participant LLM as Nuntis (Gemini / Workers AI / Template)

  C->>API: POST /api/events (Bearer Token + JSON)
  API->>D1: Sensis INSERT ON CONFLICT DO NOTHING
  alt Duplicate idempotency_key
    API-->>C: 200 OK (status: duplicate)
  else New Event
    API->>Q: Enqueue { eventId }
    API-->>C: 202 Accepted (eventId)
  end
  Q->>P: Deliver batch (max_batch_size: 2)
  P->>D1: Memoris batch read (4 bounded queries)
  P->>P: Auguris score -> Arbis rank -> Lexis compliance loop
  alt Candidate Approved
    P->>LLM: Zero-PII context -> Gemini 3.5 Flash-Lite
    alt Rate limit / timeout / fact-check fail
      P->>LLM: Fallback -> Workers AI -> Localized Template
    end
    P->>D1: Persist decision + notification + quota_usage
  else All Candidates Vetoed
    P->>D1: Persist NO_SEND decision (0 LLM calls)
  end
  P->>Q: msg.ack()
```

---

## 2. Platform Research & Free-Tier Audit Findings (Verified 9 Dec 2026)

Before finalizing the architecture, we audited the local workstation environment and verified live Dec 2026 documentation across Cloudflare Developer Platform, Google AI Studio, and Cloudflare Workers best practices.

### 2.1 Local Workstation Audit
- **OS & Shell:** Windows (PowerShell)
- **Already Installed:** `node` (`v24.13.0`), `npm`, `npx`, `pnpm`, `git`
- **Not Yet Installed Globally:** `wrangler`, `cf`, `ollama`, `python`
- **Impact:** Node `v24.13.0` satisfies both Wrangler v4 and Cloudflare CLI requirements (`>= 22.18`). Installing `wrangler` as a project devDependency keeps the toolchain reproducible without requiring global setup, while optional local `ollama` installation enables unlimited $0 offline prompt iteration.

### 2.2 Cloudflare Services Availability & Limit Findings (`developers.cloudflare.com`)
1. **Workers Core (Free Plan — $0, No Credit Card Required):**
   - **Quotas:** 100,000 requests/day (shared across scripts on the account, resets `00:00 UTC`), **10 ms active CPU time per invocation**, 128 MB RAM, 50 external subrequests (1,000 Cloudflare service subrequests), 64 MiB max Worker size, up to 100 Workers/account.
   - **Failure Behavior:** Exceeding free limits fails requests with an error rather than incurring automatic overage charges.
   - **Architectural Impact:** Network I/O wait (`await fetch(...)`, `await env.DB...`) does **not** burn the 10 ms CPU budget—only synchronous JS execution does. Keep JSON payloads compact, use Zod `>= 4.5.0` (lower heap retention), and minimize synchronous loops.
2. **Workers Static Assets (Replaces Pages for New Projects):**
   - **Quotas:** Up to 20,000 static files per Worker version, max 25 MiB per file.
   - **Architectural Impact:** Setting `run_worker_first: ["/api/*"]` and `not_found_handling: "single-page-application"` serves the React SPA directly from edge cache without consuming Worker invocation CPU.
3. **Cloudflare D1 (Serverless SQLite):**
   - **Quotas:** Available on Free Plan without a credit card; up to 10 DBs/account, **5 GB total storage (500 MB max per DB)**, **5 million rows read/day**, **100,000 rows written/day**, **50 queries per Worker invocation**.
   - **Architectural Impact:** Batch **Memoris** reads (`env.DB.batch([...])`) to ~4 indexed queries per event, store monetary amounts in integer minor units, and schedule a daily Cron job to prune synthetic events > 30 days old.
4. **Cloudflare Queues (Resolved — Confirmed Available on Workers Free):**
   - **Quotas:** Up to 10,000 queues/account, **10,000 operations/day**, fixed **24-hour message retention** (non-configurable on Free), 128 KB max message size, up to 100 messages per batch (`256 KB` max `sendBatch`), max 5,000 msg/sec, up to 100 retries, 15 min max consumer wall-clock duration.
   - **Operation Math:** Each **64 KB** chunk written, read, or deleted counts as 1 operation. A normal message takes **3 operations** (1 write + 1 read + 1 ack/delete) -> **~3,333 queued messages/day** at 0 retries. Each retry adds 1 read operation; DLQ routing adds 1 write operation.
   - **CPU Gotcha on Free Plan:** Although Queues docs describe configurable `limits.cpu_ms` up to 5 min on Paid plans, Free plan Workers remain capped at **10 ms active CPU per invocation**. Set `max_batch_size: 2`, `max_concurrency: 1`, and use per-message `msg.ack()` / `msg.retry()`.
5. **Cloudflare Vectorize (Resolved Conflict from `cognis-ai-plan.md`):**
   - **Status:** Confirmed available on **Workers Free** (resolving the note in [cognis-ai-plan.md](./cognis-ai-plan.md)): **5 million stored vector dimensions**, **30 million queried vector dimensions/month**, up to 100 indexes/account, up to 1,536 dimensions/vector, free egress.
   - **Dimension Math:** With 384-dim embeddings (`@cf/baai/bge-small-en-v1.5`), 5M stored dims holds ~13,020 chunks. Indexing 50 policy/product docs uses only **19,200 stored dims (0.38% of free quota)**.
   - **Important Gotchas:** Vector mutations are asynchronous (not immediately searchable after write), and filterable metadata indexes must be created *before* upserting vectors.
6. **Cloudflare Workers AI (Neuron Economics & Local Dev Gotcha):**
   - **Quotas:** **10,000 Neurons/day** free on both Free & Paid plans (resets `00:00 UTC`), ~300 RPM default text-generation limit. Note: certain frontier models require Paid billing, while small open models run within the Free daily Neuron pool.
   - **Verified Model Neuron Rates (per 1M tokens):**
     - `@cf/meta/llama-3.2-1b-instruct`: `2,457` input / `18,252` output Neurons
     - `@cf/meta/llama-3.2-3b-instruct`: `4,625` input / `30,475` output Neurons
     - `@cf/baai/bge-small-en-v1.5` (embeddings): `1,841` input Neurons
     - `@cf/baai/bge-m3` (embeddings): `1,075` input Neurons
     - `@cf/baai/bge-large-en-v1.5` (embeddings): `18,582` input Neurons
   - **Local Dev Gotcha:** Running `env.AI.run(...)` during local `wrangler dev` still hits Cloudflare's remote inference API and consumes daily Neurons—use `LLM_PROVIDER=ollama` or `template` locally!
7. **Cloudflare Workflows & SQLite Durable Objects (Available Free Expansion Options):**
   - **Workflows:** Available on Workers Free (**3,000 steps/day**, **1 GB-month** storage, unlimited I/O wait, **10 ms CPU/step**). Not required for v1 (Queues + D1 is simpler and faster), but available free if multi-day step waits are ever added.
   - **Durable Objects (SQLite-backed):** Available on Workers Free (**100,000 req/day**, **13,000 GB-s/day**, **5M SQLite rows read/day**, **100k rows written/day**, **5 GB storage**). Legacy KV-backed DOs are paid-only. Useful later if sub-minute alarms or WebSocket push notifications are desired.
8. **AI Gateway, Observability, Cron Triggers, KV & Workers Builds:**
   - **AI Gateway:** Core analytics, caching (up to 25 MB/req), rate limiting, and routing are **free** (up to 10 gateways/account, zero token markup). New gateways (post-Sep 24, 2026) share unified Workers Logs limits. **Never enable** Guardrails (billed Workers AI usage) or Unified Billing (5% fee).
   - **Workers Logs & Traces:** Free plan includes **0.5 GB/day ingestion** and **7-day retention** (stops ingesting until `00:00 UTC` if exhausted, no overage charges). Must explicitly enable both `observability.enabled` and `observability.traces.enabled`.
   - **Cron Triggers:** Free plan includes **5 Cron Triggers/account**, minimum interval 1 minute (`* * * * *`).
   - **Workers KV:** Free plan includes 100k reads/day, 1k writes/day, 1 GB storage (1 write/sec per key limit). D1 + Workers Cache API are preferred for Cognis state.
   - **Workers Builds (CI/CD):** Free plan includes **3,000 build minutes/month**, 1 concurrent build, 20-min build timeout, 2 vCPU / 8 GB RAM / 20 GB disk, 90-day log retention.

### 2.3 Google Gemini API (`gemini-3.5-flash-lite`) Findings (`ai.google.dev`)
- **Model & Cost:** `gemini-3.5-flash-lite` is available on the unbilled Google AI Studio Free Tier ($0, no billing account required) with a 1M-token context window.
- **Rate Limits (Enforced Per Project, Not Per Key):** Typically up to **15 RPM**, **250,000 input TPM**, and **500 RPD** for Flash-Lite models (resets midnight Pacific Time; verify exact live account quotas at `aistudio.google.com/rate-limit`). Creating multiple keys in the same project shares the same quota pool; exceeding throws `429 Resource Exhausted`.
- **Data Privacy:** Unbilled free-tier inputs/outputs may be reviewed or used by Google to improve models -> mandates **synthetic data only** + structural Zero-PII stripping before outbound calls.
- **Critical REST Payload Quirks (`v1beta/models/gemini-3.5-flash-lite:generateContent`):**
  - Uses `generationConfig.thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }` (defaults to `"minimal"` for fastest, lowest-token generation).
  - **Ignores** `temperature`, `topK`, and `topP`, and **returns an error if `frequencyPenalty` or `presencePenalty` are passed**.
  - The final message in `contents` **must** have `"role": "user"`.

### 2.4 Tooling, Testing & Security Research Takeaways
- **Testing (`@cloudflare/vitest-plugin`):** Replaces deprecated `@cloudflare/vitest-pool-workers` and runs tests directly inside `workerd` + Miniflare with isolated storage and D1 migration helpers (`readD1Migrations`). *Gotcha:* the Vitest plugin auto-injects `nodejs_compat`, so `wrangler.jsonc` must explicitly declare `"compatibility_flags": ["nodejs_compat"]`.
- **CLI Decision (`wrangler` vs `cf`):** Cloudflare's newer `cf` CLI (`cloudflare.config.ts`) is in beta, whereas Cloudflare's official Hono + React SPA guide, D1 migrations, Queues, Vectorize, and `@cloudflare/vitest-plugin` standardize on **`wrangler.jsonc`** (`npx wrangler`).
- **Workers Security & Runtime Rules:** Generate `Env` via `npx wrangler types`; compare Bearer tokens using `crypto.subtle.timingSafeEqual` over SHA-256 hashes; never destructure `ctx` (`ctx.waitUntil` loses `this`); never store request state at module scope; never use `ctx.passThroughOnException()`.

---

## 3. Verified $0 Free-Tier Stack & Quota Budget

All services below were verified against Cloudflare and Google AI Studio free-tier documentation (checked Dec 2026):

| Layer | Service | Verified Free-Tier Allowance | Cognis Expected Load | Built-in Protection / Circuit Breaker | Cost |
|---|---|---|---|---|---|
| **API & Orchestration** | Cloudflare Workers (Hono TS) | 100,000 req/day; 10 ms CPU/invocation; 128 MB RAM | < 2,000 req/day | Compact DTOs, Zod >= 4.5.0, `max_batch_size: 2`, `< 3 ms` CPU target | **$0** |
| **Frontend Hosting** | Workers Static Assets | 20,000 files/version; 25 MiB/file; static hits free | ~10–15 bundled Vite assets | `run_worker_first: ["/api/*"]` avoids Worker CPU on UI loads | **$0** |
| **Database** | Cloudflare D1 (SQLite) | 10 DBs; 5 GB total (500 MB/DB); 5M reads/day; 100k writes/day; 50 queries/req | < 20k reads/day; < 2k writes/day | Covering indexes; `DB.batch()` (~4 queries/event); daily Cron prune | **$0** |
| **Async Events** | Cloudflare Queues + DLQ | 10,000 ops/day (~3,333 msgs/day @ 3 ops/msg); 24h retention | 50–500 events/day | `?sync=true` option for benchmarks; circuit breaker at 8,500 ops/day | **$0** |
| **Primary LLM** | Gemini 3.5 Flash-Lite (AI Studio) | ~15 RPM; ~250k TPM; ~500 RPD/project (check AI Studio rate-limit page) | 50–150 calls/day | `thinkingLevel: "minimal"`, 3.2s timeout, D1 cap at 400 RPD | **$0** |
| **Fallback LLM** | Cloudflare Workers AI | 10,000 Neurons/day (resets 00:00 UTC) | < 1,500 Neurons/day on fallback | `@cf/meta/llama-3.2-3b-instruct` (or `1b`); short-circuit at 8,500 Neurons | **$0** |
| **RAG (Optional)** | Vectorize + `@cf/baai/bge-small-en-v1.5` | 5M stored dims; 30M queried dims/mo; 384 dims/vector | ~50 policy chunks (19.2k stored dims = 0.38%) | Pre-indexed tiny policy corpus + deterministic D1 fallback offline | **$0** |
| **AI Proxy (Optional)** | Cloudflare AI Gateway | Core analytics, caching, rate limits free (10 gateways/account) | < 500 logs/day | Response cache for policy phrasing; Guardrails & Unified Billing disabled | **$0** |
| **Scheduled Tasks** | Cron Triggers | 5 Cron Triggers/account (min 1 min interval) | 1 daily job (`0 0 * * *`) | Prunes synthetic telemetry > 30 days to keep D1 < 500 MB | **$0** |
| **Observability** | Workers Logs & Traces | 0.5 GB/day ingestion; 7-day retention | < 5 MB/day | Structured JSON logs (`1.0` sample), traces (`0.1` sample) | **$0** |
| **Local LLM Dev** | Ollama (Local) | Unlimited local inference | Unlimited prompt iteration | `LLM_PROVIDER=ollama` in `.dev.vars` | **$0** |
| **CI/CD** | GitHub Actions + CF Workers Builds | GH Actions: Unlimited (public) / 2,000 min/mo (private); CF Builds: 3,000 min/mo | ~150 min/mo | Deterministic template-only tests in CI (0 external LLM quota burn) | **$0** |

### Strict Free-Tier Rules (Zero-Card Guarantee)
1. **Explicitly Excluded Services (Never Enable):** R2 (often requires card activation), AI Gateway Guardrails (billed Workers AI calls), Unified Billing (5% fee), Workers Logpush (paid), paid external DBs (Supabase/Postgres), paid Auth SaaS, paid SMS/Email providers (Twilio/SendGrid).
2. **10 ms CPU Budget Rule:** On Workers Free, every Worker invocation (HTTP, Queue consumer, Cron) shares the **10 ms active CPU limit** (async `await fetch` / D1 wait does **not** count as CPU). Keep synchronous JSON parsing, loops, and regex work lightweight (`< 3 ms`), and set queue consumer `max_batch_size: 2` and `max_concurrency: 1`.
3. **Daily Quota Circuit Breaker:** A `quota_usage(date_utc, resource, used_count)` table tracks Gemini calls, Workers AI estimated neurons, and Queue ops. Above **85%** of any free daily cap, **Nuntis** routes directly to deterministic localized templates rather than triggering 429 failures.
4. **Gemini Free-Tier API & Privacy Quirks:**
   - Unbilled Google AI Studio prompts may be used by Google to improve models -> **Synthetic data only**, plus strict allowlist PII stripping before any outbound LLM call.
   - `gemini-3.5-flash-lite` rejects `frequencyPenalty` / `presencePenalty` and ignores custom `temperature`/`topK`/`topP`. Use `generationConfig: { thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }, maxOutputTokens: 160 }`, and ensure the last entry in `contents` has `role: "user"`.

---

## 4. Target Repository Layout

```text
cognis-multi-agent/
├── .agent/
│   ├── README.md                     # Onboarding hub & reading order
│   ├── rules/                        # Always-on governance & guardrails
│   ├── architecture/                 # Pipeline, D1, LLM/RAG, free-tier limits
│   ├── plans/
│   │   ├── cognis-ai-plan.md         # Original master concept document (preserved)
│   │   ├── cognis-production-plan.md # This full production & free-tier blueprint
│   │   └── ...                       # master-plan, phase-tracker & phase specs
│   ├── skills/                       # Modular SKILL.md procedures
│   ├── workflows/                    # Step-by-step agent runbooks
│   └── agents/                       # Subagent role charters
├── package.json                      # Scripts: dev, test, typecheck, lint, benchmark, cf-typegen, deploy:*
├── tsconfig.json
├── wrangler.jsonc                    # Environments: default/local, staging, production
├── vitest.config.ts                  # @cloudflare/vitest-plugin (real workerd + Miniflare D1/Queues)
├── .dev.vars.example                 # Template for local secrets (LLM_PROVIDER=ollama, keys)
├── .github/workflows/
│   ├── ci.yml                        # Typecheck + lint + Vitest runtime tests + dry-run deploy check
│   └── deploy.yml                    # Staging on develop, Production on main + remote D1 migrations
├── migrations/
│   ├── 0001_init.sql                 # Core 6 tables + indexes
│   └── 0002_vigilis_quotas_rag.sql   # action_performance, quota_usage, policy_docs
├── src/
│   ├── worker/
│   │   ├── index.ts                  # Hono fetch handler + Queue consumer + Cron scheduled() handler
│   │   ├── middleware/
│   │   │   ├── auth.ts               # Web Crypto timingSafeEqual Bearer token guard
│   │   │   └── observability.ts      # Structured JSON logs, traceId, latency/CPU diagnostics
│   │   └── routes/
│   │       ├── events.ts             # POST /api/events, GET /api/events/:id
│   │       ├── notifications.ts      # GET /api/notifications, POST /api/notifications/:id/outcome
│   │       ├── customers.ts          # GET /api/customers (synthetic personas & 360 state)
│   │       ├── scenarios.ts          # POST /api/scenarios/seed, POST /api/scenarios/:name
│   │       └── admin.ts              # GET /api/admin/metrics, /api/admin/quotas, POST /api/benchmarks/run
│   ├── orchestrator/
│   │   └── cognis.ts                 # Fixed pipeline runner + Lexis veto loop
│   ├── agents/
│   │   ├── sensis.ts                 # Zod 4.5+ schema validation + atomic D1 idempotency
│   │   ├── memoris.ts                # Single-batch D1 Customer 360 loader
│   │   ├── auguris.ts                # Deterministic churn/propensity/anomaly scorer
│   │   ├── arbis.ts                  # Next Best Action ranker + Vigilis lift multiplier
│   │   ├── lexis.ts                  # Zero-LLM compliance, consent, quiet-hours & cap veto engine
│   │   ├── nuntis.ts                 # Zero-PII context builder, generateMessage(), verifier, D1 insert
│   │   └── vigilis.ts                # Outcome ingestion & atomic action_performance lift update
│   ├── llm/
│   │   ├── provider.ts               # Unified generateMessage() interface + fallback chain + quota guard
│   │   ├── gemini.ts                 # Gemini 3.5 Flash-Lite REST client
│   │   ├── workers-ai.ts             # env.AI binding wrapper (@cf/meta/llama-3.2-3b-instruct)
│   │   ├── ollama.ts                 # Local Ollama adapter
│   │   ├── templates.ts              # Multilingual deterministic templates (en / hi / ta)
│   │   └── verifier.ts               # Numeric, currency, date & PII-leak post-generation validator
│   ├── rag/
│   │   ├── indexer.ts                # Policy/product doc chunking & Vectorize seeding
│   │   └── retriever.ts              # Vectorize semantic search + D1 keyword fallback
│   ├── data/
│   │   ├── seed.ts                   # Deterministic seeded synthetic customers, txns & policy docs
│   │   └── benchmark-events.ts       # 50 labeled synthetic events with expected decisions & facts
│   ├── shared/
│   │   └── types.ts                  # Shared types across Worker, pipeline, benchmarks & UI
│   └── ui/                           # React + Vite SPA served via Workers Static Assets
│       ├── index.html
│       ├── main.tsx
│       ├── App.tsx
│       └── components/
│           ├── NotificationFeed.tsx
│           ├── PipelineXray.tsx
│           ├── ScenarioLab.tsx
│           └── BenchmarkQuotaPanel.tsx
├── scripts/
│   └── run-benchmark.ts              # Single-command CLI benchmark runner
└── tests/
    ├── sensis-memoris.test.ts
    ├── auguris-arbis-lexis.test.ts
    ├── nuntis-verifier.test.ts
    ├── vigilis-feedback.test.ts
    └── pipeline-e2e.test.ts
```

---

## 5. Data Model & Migrations (Cloudflare D1)

All currency values use **integer minor units** (e.g., `amount_minor` in paise/cents) to eliminate floating-point discrepancies during factual verification.

- **`0001_init.sql` (Core Tables)**:
  - `customers`: `id`, `persona_label` (synthetic display alias, never passed to LLMs), `segment` (`salaried` | `student` | `sme` | `hni`), `language` (`en` | `hi` | `ta`), `channel`, `consent_servicing`, `consent_marketing`, `daily_cap`, `weekly_cap`, `quiet_hours_start`, `quiet_hours_end`, `timezone`, `current_balance_minor`, `upcoming_bill_minor`, `upcoming_bill_due_date`, `avg_monthly_spend_minor`.
  - `transactions`: `id`, `customer_id`, `amount_minor`, `currency`, `category`, `direction`, `created_at` + index `(customer_id, created_at DESC)`.
  - `events`: `id`, `idempotency_key UNIQUE`, `customer_id`, `type`, `payload`, `status` (`queued` | `processed` | `vetoed` | `dead_letter`), `created_at`, `processed_at` + index `(customer_id, created_at DESC)`.
  - `decisions`: `id`, `event_id UNIQUE`, `customer_id`, `action`, `score`, `auguris_scores`, `lexis_result` (`APPROVED` | `VETOED`), `reason`, `trace_json`, `created_at`.
  - `notifications`: `id`, `decision_id UNIQUE`, `customer_id`, `action`, `title`, `text`, `source` (`gemini` | `workers_ai` | `template`), `latency_ms`, `validation_passed`, `created_at` + index `(customer_id, created_at DESC)`.
  - `outcomes`: `id`, `notification_id UNIQUE`, `opened`, `clicked`, `dismissed`, `updated_at`.
- **`0002_vigilis_quotas_rag.sql` (Feedback, Quotas & Policy Docs)**:
  - `action_performance`: `(segment, action)` primary key, `sent_count`, `opened_count`, `clicked_count`, `dismissed_count`, `lift_multiplier`, `updated_at`.
  - `quota_usage`: `(date_utc, resource)` primary key, `used_count`.
  - `policy_docs`: `id`, `action`, `product_code`, `language`, `title`, `content`, `max_cap_text` (serves as D1 fallback when Vectorize/RAG is disabled or running locally).

---

## 6. Phased Production Roadmap (Phase 0 → Phase 7)

### Phase 0 — Foundation, Tooling & Environment Isolation
- Initialize TypeScript project on Node `v24.13.0` with `hono`, `zod` (`>=4.5.0`), `react`, `react-dom`, `wrangler`, `@cloudflare/vite-plugin`, `@cloudflare/vitest-plugin`, `vitest`.
- Configure `wrangler.jsonc` with:
  - `compatibility_date: "2026-12-09"`, `compatibility_flags: ["nodejs_compat"]`.
  - Workers Static Assets (`directory: "./dist/client"`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`).
  - `observability`: `enabled: true`, `logs: { enabled: true, head_sampling_rate: 1 }`, `traces: { enabled: true, head_sampling_rate: 0.1 }`.
  - `queues`: producer `EVENTS_QUEUE -> cognis-events`; consumer `max_batch_size: 2`, `max_batch_timeout: 2`, `max_retries: 3`, `dead_letter_queue: "cognis-events-dlq"`; DLQ consumer marking `status = 'dead_letter'`.
  - `triggers.crons: ["0 0 * * *"]`.
  - Separate `[env.staging]` and `[env.production]` D1 databases and queues so staging tests never pollute production data.
- Generate `Env` types with `npx wrangler types` (never hand-written).
- Secrets managed exclusively via `.dev.vars` (gitignored) locally and `wrangler secret put` (`GEMINI_API_KEY`, `INGEST_API_KEY`, `ADMIN_TOKEN`) remotely.

### Phase 1 — Schema, Synthetic Seed & Sensis Ingestion
- Implement D1 SQLite migrations and deterministic seeded PRNG fixtures (`src/data/seed.ts`) covering all customer segments, opt-outs, quiet hours, near-cap profiles, and multilingual locales (`en`, `hi`, `ta`).
- Build **Sensis** (`src/agents/sensis.ts`):
  - Validate payloads with strict bounded Zod schemas.
  - Enforce atomic idempotency via `INSERT INTO events ... ON CONFLICT(idempotency_key) DO NOTHING RETURNING id`.
  - Authenticate write/admin routes via Web Crypto `crypto.subtle.timingSafeEqual` over SHA-256 digests.
  - Default to async enqueue (`env.EVENTS_QUEUE.send`), with a gated `?sync=true` option for deterministic local testing and benchmark runs.

### Phase 2 — Deterministic Core (`Memoris → Auguris → Arbis → Lexis`)
- **Memoris**: Single `env.DB.batch([...])` round-trip (4 bounded queries: profile, last 15 transactions + 30d category aggregates, 24h/7d notification counts + 72h recent actions, and `action_performance` lifts).
- **Auguris**: Pure deterministic TypeScript scoring (`liquidityStress`, `spendAnomaly`, `savingsPropensity`, `churnRisk`) behind a clean `AugurisScorer` interface (`< 0.2 ms` CPU) so ML coefficients can drop in later without refactoring the pipeline.
- **Arbis**: Scores candidate actions (`LOW_BALANCE_BILL_ALERT`, `LARGE_SPEND_VERIFY`, `SALARY_SWEEP_SAVINGS`, `FD_TOPUP_OFFER`, `SPEND_BUDGET_INSIGHT`, `AUTOPAY_SETUP_NUDGE`) via `baseEventRelevance * augurisPropensity * vigilisLiftMultiplier`.
- **Lexis**: Deterministic compliance engine (zero LLM calls) checking:
  1. `consent_servicing` / `consent_marketing` flags.
  2. 24h & 7d frequency caps (with explicit emergency servicing alert rules).
  3. 72h duplicate promotional action cooldown.
  4. Customer-timezone quiet hours.
- **Cognis Loop**: Walks `Arbis` ranked list top-down; first approved candidate goes to `Nuntis`. If all fail, persists `NO_SEND` audit record with **0 LLM calls**.

### Phase 3 — Nuntis, Zero-PII Guardrail, Factual Verifier & Optional Vectorize RAG
- Implement `generateMessage()` (`src/llm/provider.ts`) with env-driven routing (`LLM_PROVIDER`: `ollama` | `gemini` | `workers_ai` | `template`).
- **Fallback Chain**: `Primary (3.2s timeout, quota < 85%) -> Workers AI (@cf/meta/llama-3.2-3b-instruct, neurons < 8,500) -> Curated Localized Template`.
- **Zero-PII Outbound Guard**: Strict `SanitizedPromptContext` allowlist + regex blocking of emails, phone numbers, or 9–18 digit account numbers before outbound fetch.
- **Inbound Factual & Compliance Verifier** (`src/llm/verifier.ts`):
  - Extracts all currency numbers, percentages, and dates from generated output and asserts 100% presence in `sourceFacts` / RAG policy docs.
  - Rejects ungrounded numbers, prohibited guarantees, or >280-char outputs -> automatically replaces with verified template and logs `validation_passed = 0`.
- **Optional Vectorize RAG** (`ENABLE_RAG=true`):
  - Embed ~20–50 policy/product snippets via `@cf/baai/bge-small-en-v1.5` (384 dims) into `cognis-policy-rag` (<0.01% of Vectorize free limit; <50 neurons one-time). Falls back cleanly to D1 `policy_docs` lookup locally/offline.

### Phase 4 — Async Queues, Vigilis Feedback Loop & Cron Maintenance
- **Queue Consumer**: Per-message `try/catch` with explicit `msg.ack()` and `msg.retry()` (never fail an entire batch for one message), plus DLQ consumer logging dead-letter state to D1.
- **Vigilis Feedback**: `POST /api/notifications/:id/outcome` updates `outcomes` idempotently and atomically adjusts `action_performance.lift_multiplier` (`clamp(0.5, 1.5, ...)` via Laplace-smoothed CTR/dismiss weighting), immediately altering subsequent `Arbis` rankings.
- **Daily Cron (`0 0 * * *`)**: Deletes synthetic events/notifications older than 30 days to keep D1 comfortably below the 500 MB per-DB free cap.

### Phase 5 — Interactive Dashboard & Notification Feed (`Workers Static Assets`)
React + Vite SPA served statically from the same Worker (`dist/client`):
1. **Customer Notification Feed**: Persona switcher (Salaried, Student, HNI, Opted-Out), delivery source badges (`Gemini` / `Workers AI` / `Template`), and interactive `Open` / `Click` / `Dismiss` controls calling Vigilis live.
2. **Pipeline X-Ray Inspector**: Full 7-stage trace per event (`Sensis -> Memoris -> Auguris -> Arbis -> Lexis vetoes -> Nuntis sanitized prompt + fact-check log -> Vigilis lift`).
3. **Scenario Lab**: 1-click triggers for *Salary Credit*, *Low Balance Before Bill*, *Unusually Large Spend*, plus adversarial *Opt-Out*, *Frequency Cap*, and *Duplicate Replay* cases.
4. **Benchmark & Quota Telemetry**: 50-event scorecard + live free-tier daily quota meters (D1, Queues, Gemini RPD, Workers AI neurons).

### Phase 6 — Runtime Testing & 50-Event Benchmark Suite
- **Runtime Test Suite**: Vitest + `@cloudflare/vitest-plugin` running inside real `workerd` with Miniflare D1 migrations and Queue bindings (`tests/*.test.ts`).
- **50-Event Benchmark Harness (`npm run benchmark`)**:
  - 50 golden synthetic events covering normal flows, multilingual messages, opt-outs, frequency caps, quiet hours, duplicates, and hallucination/fallback paths.
  - Supports `--mode template` (deterministic $0 CI verification) and `--mode live --pace-rpm 12` (spaced real-Gemini runs respecting 15 RPM limit).
  - Evaluates all 7 target KPIs from [cognis-ai-plan.md](./cognis-ai-plan.md):

| Benchmark Metric | Target | Enforcement |
|---|---|---|
| Compliance violations | `0` | Hard CI & benchmark failure |
| Factual errors in sent messages | `0` | Verifier unit tests + benchmark assertion |
| Decision accuracy | `>= 85%` | Golden dataset match |
| Message quality (manual 1–5 vs generic) | `>= 4.0` | Side-by-side export in `benchmarks/latest-report.json` |
| Latency (event -> notification) | `p95 < 5,000 ms` | End-to-end timing capture |
| LLM calls per notification | `<= 1.0` | Quota & trace counter assertion |
| Fallback rate | `< 10%` | Live paced benchmark check |

### Phase 7 — CI/CD, Security Hardening, Production Deployment & Demo Runbook
- **GitHub Actions CI (`.github/workflows/ci.yml`)**: Runs on every PR/push: `tsc --noEmit` -> linter -> `vitest run` (`@cloudflare/vitest-plugin`, template mode = $0 LLM burn) -> `wrangler deploy --dry-run`.
- **CD (`.github/workflows/deploy.yml` or Cloudflare Workers Builds)**:
  - `develop` branch -> applies staging D1 migrations & deploys `--env staging`.
  - `main` branch -> applies production D1 migrations & deploys `--env production`.
- **Day-2 & Demo-Day Runbook**:
  - Pre-demo: verify daily free-tier quotas reset cleanly, run `POST /api/scenarios/seed`, execute the 3 scenarios end-to-end, verify fallback drill, and record a backup demo video.
  - Instant rollback: `npx wrangler rollback --env production` (noting D1 schema migrations remain forward-compatible).

---

## 7. Verification & Acceptance Checklist

### Automated Verification Commands
- `npx wrangler types` & `npx tsc --noEmit` — verifies generated binding types and strict TypeScript contracts.
- `npx wrangler d1 migrations apply cognis-db --local` — verifies clean schema initialization.
- `npx vitest run` — runs all agent, verifier, feedback, and end-to-end tests inside local `workerd`.
- `npx wrangler deploy --dry-run --env staging` & `--env production` — verifies Worker bundle packaging (note: full builds run in CI or when explicitly requested).
- `npm run benchmark -- --target local --mode template` — validates all 50 synthetic events deterministically at $0 cost.

### Manual Staging & Production Checks
1. Confirm Cloudflare dashboard billing remains on **Workers Free** with zero payment method attached.
2. Run the 3 headline scenarios (*Salary Credit*, *Low Balance Before Bill*, *Unusually Large Spend*) in the live UI and inspect **Pipeline X-Ray** for Zero-PII prompts and 0 factual errors.
3. Dismiss an offer multiple times in the Notification Feed and verify **Vigilis** lowers that action's rank in **Arbis** on the next event.
4. Simulate a Gemini 429 / invalid key on staging and confirm graceful fallback (`Workers AI -> Template`) under 5s with structured error telemetry in Workers Logs.

---

## 8. Open Architectural Confirmations (Before Phase 0 Coding)

1. **Frontend UI:** React + TypeScript + Vite SPA bundled via **Workers Static Assets** inside the same Worker (recommended), or plain static HTML/JS?
2. **Vectorize RAG:** Enable Vectorize + `@cf/baai/bge-small-en-v1.5` policy RAG in **Phase 3** (behind `ENABLE_RAG` flag + D1 fallback), or defer to **Phase 6**?
3. **Cloudflare CLI:** Standardize on project-local **Wrangler v4 (`wrangler.jsonc`)** (best match for Hono + React SPA, D1 migrations, Queues, Vectorize, and `@cloudflare/vitest-plugin`) vs. `cf` CLI (`cloudflare.config.ts`)?
4. **GitHub Visibility & Auth:** Public GitHub repo (unlimited free CI minutes) vs. private repo (2,000 free CI min/mo), and confirmation of lightweight Bearer API-key + persona-switcher auth for the demo/production deployment?
