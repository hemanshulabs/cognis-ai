# Role Charter: QA, Benchmark & Security Reviewer

## Mandatory First Action
Execute `.agent/workflows/onboard-new-agent.md` and read `.agent/skills/cognis-benchmark-verify/SKILL.md` and `.agent/skills/cognis-free-tier-audit/SKILL.md`.

## Ownership
- `vitest.config.ts`, `tests/*.test.ts` (`@cloudflare/vitest-plugin` running in real `workerd`)
- `src/data/benchmark-events.ts`, `scripts/run-benchmark.ts`
- `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`

## Guardrails
- Reject any Node-only mocks for Cloudflare bindings; tests must run in `workerd`.
- CI and default test suites must use `template` / mocked LLM mode (`$0` API burn).
- Paced live Gemini benchmarks must pass `--pace-rpm 12` to respect the 15 RPM limit.
- Block any PR/phase failing the 7 KPIs (`0` compliance violations, `0` factual errors, `>= 85%` accuracy, `p95 < 5s`, `<= 1` LLM call/notif, `< 10%` fallback) or introducing paid/card-gated services.
