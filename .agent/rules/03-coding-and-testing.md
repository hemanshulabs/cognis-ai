---
description: TypeScript, Cloudflare Workers, Hono, D1, Queues, Gemini API, security, and testing conventions for Cognis AI.
trigger: always_on
---

# Rule 03: Coding, Security & Testing Standards

## TypeScript & Cloudflare Workers Standards
- **Binding Types:** Generate `Env` with `npx wrangler types` from `wrangler.jsonc`. **Never** hand-write `interface Env` or cast bindings to `any`.
- **Compatibility:** `wrangler.jsonc` **must** set `"compatibility_flags": ["nodejs_compat"]` and a current `compatibility_date` (`2026-12-09` or later).
- **Validation:** Use **Zod `>= 4.5.0`** (lower heap footprint on Workers' 128 MB RAM limit).
- **Context Safety:** Never destructure `ctx` (`const { waitUntil } = ctx` throws `Illegal invocation`). Never store request-scoped state in module-level mutable variables. Never use `ctx.passThroughOnException()`.
- **Native Bindings:** Always access D1, Queues, Workers AI, and Vectorize through `env.*` bindings—never call Cloudflare REST APIs from inside a Worker.
- **Observability:** Emit structured JSON logs (`console.log(JSON.stringify({...}))`) with `traceId`, `eventId`, `stage`, and `latencyMs`. Never concatenate unstructured log strings or log secrets.

## Database & Queue Safety
- **Monetary Precision:** Store all money amounts in D1 as **integer minor units** (`amount_minor`), never floats.
- **Atomic Idempotency:** Deduplicate in `Sensis` via `INSERT ... ON CONFLICT(idempotency_key) DO NOTHING RETURNING id` — never use check-then-insert.
- **Parameterized SQL:** Always bind values with `.bind(...)`; never interpolate variables into SQL strings.
- **Per-Message Queue Ack:** Handle each queue message inside its own `try/catch`; call `msg.ack()` on success or permanent invalid payload (after recording diagnostics) and `msg.retry()` only on transient errors.

## Security & Secrets
- Store secrets (`GEMINI_API_KEY`, `INGEST_API_KEY`, `ADMIN_TOKEN`) exclusively via `.dev.vars` (gitignored) locally and `wrangler secret put` in remote environments.
- Authenticate write/admin endpoints using `crypto.subtle.timingSafeEqual()` over SHA-256 hashes of the presented and expected Bearer tokens.
- Use `crypto.randomUUID()` for IDs—never `Math.random()`.

## Gemini 3.5 Flash-Lite API Rules
- Endpoint: `v1beta/models/gemini-3.5-flash-lite:generateContent`
- Use `generationConfig.thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }`.
- **Do not** send `frequencyPenalty` or `presencePenalty` (causes API error on `gemini-3.5-flash-lite`).
- Ensure the final item in `contents` has `"role": "user"`.

## Testing & Build Policy
- Run runtime tests inside real `workerd` using `@cloudflare/vitest-plugin` (never deprecated `@cloudflare/vitest-pool-workers` and never Node mocks for D1/Queues).
- **Only run `npm run build` when explicitly requested by the user.** Use `npx tsc --noEmit`, `npx vitest run`, and `npx wrangler deploy --dry-run` for verification unless told otherwise.
