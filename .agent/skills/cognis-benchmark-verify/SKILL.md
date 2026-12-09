---
name: cognis-benchmark-verify
description: Executes @cloudflare/vitest-plugin runtime tests inside workerd and runs the 50-event Cognis synthetic benchmark harness without wasting free-tier LLM quotas. Use when validating changes or checking phase exit criteria.
---

# Cognis Benchmark & Runtime Verification Skill

## Standard Verification Sequence
1. **Types & Bindings:**
   - `npx wrangler types`
   - `npx tsc --noEmit`
2. **Local D1 Migrations & Runtime Tests (`workerd`):**
   - `npx wrangler d1 migrations apply cognis-db --local`
   - `npx vitest run`
3. **50-Event Benchmark (Zero-Quota Mode for CI/Dev):**
   - `npm run benchmark -- --target local --mode template`
4. **50-Event Benchmark (Paced Live Gemini Mode — Use Sparingly):**
   - Check remaining daily quota (`< 100/500 RPD` used) before running.
   - `npm run benchmark -- --target local --mode live --pace-rpm 12`
5. **Bundle Check:**
   - `npx wrangler deploy --dry-run --env staging`
   - Remember: **only run `npm run build` when explicitly requested by the user.**

## Required Target KPIs
- Compliance violations: `0`
- Factual errors: `0`
- Decision accuracy: `>= 85%`
- Latency p95: `< 5,000 ms`
- LLM calls per notification: `<= 1.0`
- Fallback rate (live paced): `< 10%`
