# Architecture 04: Verified Free-Tier Limits & Workstation Reference

All figures below were verified on **9 Dec 2026** against live `developers.cloudflare.com` and `ai.google.dev` documentation and local machine checks.

---

## 1. Local Workstation Baseline
- **OS:** Windows (PowerShell 5.1)
- **Installed:** `node` (`v24.13.0`), `npm`, `npx`, `pnpm`, `git`
- **Not Globally Installed:** `wrangler`, `cf`, `ollama`, `python`
- **Action:** Install `wrangler` as a project devDependency (`npx wrangler ...`), optionally install Ollama locally for offline LLM work.

---

## 2. Cloudflare Workers Free Plan Limits ($0, No Credit Card)

| Service | Free-Tier Ceiling | Reset / Scope | Critical Design Constraint |
|---|---|---|---|
| **Workers Compute** | `100,000` req/day; **10 ms CPU/invocation**; `128 MB` RAM; `50` external subrequests (`1,000` CF subrequests); `64 MiB` max Worker size; `100` Workers/account | Daily `00:00 UTC` across account | Async I/O wait is free; synchronous JS CPU must stay `< 3 ms`. Use Zod `>= 4.5.0`. |
| **Workers Static Assets** | `20,000` files/version; `25 MiB` max file | Per version | Set `run_worker_first: ["/api/*"]` so UI loads skip Worker CPU. |
| **D1 (SQLite)** | `10` DBs; `5 GB` total (`500 MB`/DB); `5M` rows read/day; `100k` rows written/day; `50` queries/invocation | Daily `00:00 UTC` | Batch reads (`DB.batch`), index `(customer_id, created_at DESC)`, prune >30d via Cron. |
| **Queues** | `10,000` ops/day; `24h` fixed retention; `10,000` queues/account; `128 KB` msg max; `100` msgs/batch; `15m` consumer wall time | Daily `00:00 UTC` | 1 msg = 3 ops (write+read+ack) -> ~3,333 msgs/day. Consumer still bound by **10 ms CPU** on Free -> `max_batch_size: 2`, `max_concurrency: 1`. |
| **Vectorize** | `5M` stored dims; `30M` queried dims/month; `100` indexes; `1,536` max dims/vector | Monthly / Total | Async write visibility; create metadata indexes before upsert. |
| **Workers AI** | `10,000` Neurons/day (~`300` RPM text gen) | Daily `00:00 UTC` | Local `wrangler dev` hits remote GPU & burns Neurons! Short-circuit at `8,500` Neurons. |
| **Workflows** | `3,000` steps/day; `1 GB-month` storage; **10 ms CPU/step** | Daily / Monthly | Available free if future multi-day waits are needed. |
| **Durable Objects (SQLite)** | `100k` req/day; `13,000` GB-s/day; `5M` SQLite reads/day; `100k` writes/day; `5 GB` storage; `100` classes | Daily `00:00 UTC` | Only SQLite-backed DOs are free (legacy KV DOs are Paid-only). |
| **AI Gateway** | Free core analytics, caching (`25 MB`/req max), rate limits; `10` gateways/account | Per account | Shares Workers Logs ingestion quota; **never enable** Guardrails or Unified Billing. |
| **Observability (Logs/Traces)** | `0.5 GB/day` ingestion; `7-day` retention; `256 KB` max log | Daily `00:00 UTC` | Structured JSON logs (`1.0` sample), traces (`0.1` sample). |
| **Cron Triggers** | `5` Cron Triggers/account; min `1 min` interval | Account-wide | Use 1 daily job (`0 0 * * *`) for cleanup & quota hygiene. |
| **Workers KV** | `100k` reads/day; `1k` writes/day; `1k` deletes/day; `1k` lists/day; `1 GB` storage; `1 write/sec` per key | Daily `00:00 UTC` | Prefer D1 over KV for transactional counters. |
| **Workers Builds (CI/CD)** | `3,000` build min/month; `1` concurrent build; `20m` timeout; `2 vCPU / 8 GB RAM`; `90d` logs | Monthly | Pair with GitHub Actions (unlimited public / `2,000 min/mo` private). |

---

## 3. Google AI Studio (`gemini-3.5-flash-lite`) Free Limits
- **Tier Cost:** `$0` (no billing account required).
- **Typical Flash-Lite Quotas (per GCP/AI Studio project, shared across all API keys):** ~`15 RPM`, ~`250,000` input TPM, ~`500 RPD` (resets midnight Pacific Time; verify live caps at `aistudio.google.com/rate-limit`).
- **Benchmark Pacing Rule:** Live Gemini benchmark runs (`50` events) must pace requests (`--pace-rpm 12`, ~4.5 minutes total) so they never hit the `15 RPM` limit.
