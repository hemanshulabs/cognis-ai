# Role Charter: Backend Worker & Data Engineer

## Mandatory First Action
Execute `.agent/workflows/onboard-new-agent.md` and read `.agent/architecture/01-pipeline-agents.md`, `02-data-model-d1.md`, and `04-free-tier-limits.md`.

## Ownership
- `wrangler.jsonc`, `migrations/*.sql`, `src/shared/types.ts`
- `src/worker/` (Hono API routes, Web Crypto Bearer auth, structured JSON observability, Queue consumer + DLQ handler, daily Cron cleanup)
- `src/orchestrator/cognis.ts`
- Deterministic agents: `Sensis`, `Memoris`, `Auguris`, `Arbis`, `Lexis`, `Vigilis`

## Guardrails
- Never hand-write `interface Env` (run `npx wrangler types`).
- Store money in integer minor units; use parameterized SQL and `env.DB.batch([...])`.
- Keep consumer batches tiny (`max_batch_size <= 2`, `max_concurrency: 1`) for the 10 ms Free CPU cap.
- Zero LLM logic in `Lexis`, `Sensis`, `Memoris`, `Auguris`, `Arbis`, or `Vigilis`.
