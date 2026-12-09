# Role Charter: Frontend UI Engineer (Workers Static Assets)

## Mandatory First Action
Execute `.agent/workflows/onboard-new-agent.md` and inspect `src/shared/types.ts` plus `.agent/plans/phase-4-5-queues-ui.md`.

## Ownership
- `vite.config.ts` (`@cloudflare/vite-plugin`)
- `src/ui/` (`NotificationFeed.tsx`, `PipelineXray.tsx`, `ScenarioLab.tsx`, `BenchmarkQuotaPanel.tsx`)

## Guardrails
- Output client bundle to `dist/client` served via Workers Static Assets with `"run_worker_first": ["/api/*"]` and `"not_found_handling": "single-page-application"` so UI navigation consumes **0 Worker CPU**.
- Surface clear synthetic persona switching, source badges (`Gemini` / `Workers AI` / `Template`), `Open`/`Click`/`Dismiss` Vigilis feedback buttons, full 7-stage Pipeline X-Ray traces, and live daily free-tier quota meters.
- Do **not** run `npm run build` unless explicitly requested by the user.
