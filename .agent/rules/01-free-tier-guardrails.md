---
description: Enforces $0 free-tier boundaries, 10ms CPU limits, forbidden paid services, and daily quota circuit breakers.
trigger: always_on
---

# Rule 01: Strict $0 Free-Tier Guardrails

## Zero-Cost & Zero-Card Mandate
Every service used in development, testing, CI/CD, staging, and production **MUST** operate strictly within verified $0 free tiers with **no credit card required**.

### Explicitly Forbidden Services & Features
- **DO NOT** enable or configure **Cloudflare R2** (may require payment method activation).
- **DO NOT** enable **AI Gateway Guardrails** (consumes billed Workers AI calls) or **Unified Billing** (5% fee).
- **DO NOT** configure **Workers Logpush** (paid).
- **DO NOT** add external paid databases (Supabase, Neon, RDS), paid Auth SaaS, paid observability SaaS, or paid SMS/Email providers (Twilio, SendGrid).
- **DO NOT** upgrade `wrangler.jsonc` limits expecting Workers Paid allowances (no 5-minute CPU `limits.cpu_ms` workarounds).

## Runtime & Quota Engineering Rules
1. **10 ms Active CPU Ceiling:** On Workers Free, HTTP handlers, Queue consumers, and Cron Triggers are strictly capped at **10 ms active CPU per invocation** (I/O `await` wait does not count).
   - Keep queue consumer `max_batch_size <= 2` and `max_concurrency = 1`.
   - Use `env.DB.batch([...])` instead of sequential queries in loops.
   - Use Workers Static Assets with `"run_worker_first": ["/api/*"]` so frontend loads use **0 Worker CPU**.
2. **Queue Operations Budget (10,000 ops/day ≈ 3,333 msgs/day):**
   - Each message = 3 ops (write + read + ack). Always support `?sync=true` (auth-gated) for 50-event benchmark sweeps so repeated testing does not exhaust Queue operations.
3. **LLM Quota Circuit Breakers:**
   - **Gemini 3.5 Flash-Lite:** ~15 RPM / ~500 RPD free ceiling. Enforce `3.2s` timeout and short-circuit to fallback at 85% daily cap (`400 RPD`).
   - **Workers AI:** 10,000 Neurons/day cap. Short-circuit to templates at `8,500` estimated Neurons.
   - **Local Dev & CI:** Always default `.dev.vars` to `LLM_PROVIDER=ollama` or `template`, and CI tests to `template`, so remote Gemini/Workers AI quotas are never consumed during routine runs.
4. **D1 Storage Hygiene:** Daily Cron (`0 0 * * *`) must prune synthetic events/notifications older than 30 days to stay well below D1's 500 MB per-database limit.
