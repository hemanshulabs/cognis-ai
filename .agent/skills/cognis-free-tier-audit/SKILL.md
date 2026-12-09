---
name: cognis-free-tier-audit
description: Audits wrangler.jsonc, dependencies, D1 queries, Queue batch settings, and LLM integrations against Cognis AI's $0 free-tier ceilings and 10 ms active CPU limit. Use whenever adding bindings, dependencies, or deployment configs.
---

# Cognis Free-Tier & 10 ms CPU Audit Skill

Use this skill before committing configuration, schema, or dependency changes.

## Audit Checklist
1. **Zero Paid / Card-Gated Features:** Verify [`.agent/rules/01-free-tier-guardrails.md`](../../rules/01-free-tier-guardrails.md) — no R2, AI Gateway Guardrails, Unified Billing, Logpush, or external paid APIs.
2. **10 ms Active CPU Limit:**
   - Check Queue consumer config uses `max_batch_size <= 2` and `max_concurrency = 1`.
   - Check D1 queries are batched via `env.DB.batch([...])` and bounded (`LIMIT`), avoiding N+1 loops.
   - Check Workers Static Assets sets `"run_worker_first": ["/api/*"]`.
   - Check `zod` version is `>= 4.5.0`.
3. **Quota Circuit Breakers:**
   - Confirm Gemini 3.5 Flash-Lite calls enforce `3.2s` timeout and check D1 `quota_usage` against the `400 RPD` cap.
   - Confirm Workers AI calls check D1 `quota_usage` against the `8,500` daily Neuron cap.
   - Confirm `.dev.vars.example` and CI tests default `LLM_PROVIDER` to `ollama` or `template`.
4. **Reference Verification:** Cross-check numbers against [`.agent/architecture/04-free-tier-limits.md`](../../architecture/04-free-tier-limits.md).
