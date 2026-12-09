# Architecture 01: Cognis 7-Agent Pipeline Contracts

**Orchestrator:** `Cognis` (`src/orchestrator/cognis.ts`) executes a fixed, auditable sequential pipeline for every banking event:
`Event -> Sensis -> Memoris -> Auguris -> Arbis -> Lexis -> Nuntis -> Vigilis`

---

## Stage-by-Stage Responsibilities & Contracts

| # | Agent | Module | Deterministic / AI | Core Responsibility |
|---|---|---|---|---|
| 1 | **Sensis** | `src/agents/sensis.ts` | 100% Code | Validate incoming event payload (Zod >= 4.5.0), authenticate caller, atomically deduplicate via `idempotency_key`, enqueue or dispatch synchronously. |
| 2 | **Memoris** | `src/agents/memoris.ts` | 100% SQL (`DB.batch`) | Load Customer 360 profile, recent 15 transactions + 30d aggregates, 24h/7d notification counts, 72h action cooldowns, and Vigilis `action_performance` stats in one round-trip. |
| 3 | **Auguris** | `src/agents/auguris.ts` | Deterministic Rules (v1) / Swappable Interface | Compute normalized `[0, 1]` behavioral scores: `liquidityStress`, `spendAnomaly`, `savingsPropensity`, `churnRisk`. |
| 4 | **Arbis** | `src/agents/arbis.ts` | Scoring Code | Generate eligible Next Best Action candidates (`ActionCandidate[]`), rank by `baseEventRelevance * augurisPropensity * vigilisLiftMultiplier`. |
| 5 | **Lexis** | `src/agents/lexis.ts` | 100% Code (Hard Veto) | Evaluate ranked candidates against consent, frequency caps, cooldowns, and local quiet hours. Cannot be overridden by any LLM. |
| 6 | **Nuntis** | `src/agents/nuntis.ts` | Zero-PII + LLM + Verifier + Template Fallback | Retrieve optional policy snippet, sanitize prompt DTO, invoke `generateMessage()` fallback chain, validate numbers/dates against `sourceFacts`, persist notification to D1 feed. |
| 7 | **Vigilis** | `src/agents/vigilis.ts` | 100% Code | Ingest `opened` / `clicked` / `dismissed` feedback, atomically update `action_performance.lift_multiplier` (`clamp(0.5, 1.5, ...)`), shifting future `Arbis` rankings. |

---

## Lexis Veto Fallback Loop (Inside Cognis Orchestrator)

1. `Arbis` outputs `candidates` sorted descending by `score`.
2. `Cognis` loops over `candidates` in order:
   - Calls `Lexis.evaluate(candidate, memorisContext, event)`.
   - Records candidate + rejection reasons in `trace_json` for Pipeline X-Ray.
   - Stops at the **first** `APPROVED` candidate.
3. **If a candidate passes:** Calls `Nuntis` (`<= 1` LLM call per notification), stores `decisions` + `notifications`, updates `events.status = 'processed'`.
4. **If zero candidates pass:** Stores `decisions(action='NO_SEND', lexis_result='VETOED')`, updates `events.status = 'vetoed'`, makes **0 LLM calls**, and sends nothing.

---

## Supported Action Catalog & Event Types

### Incoming Event Types
- `SALARY_CREDIT` — Payroll or recurring income credit.
- `LOW_BALANCE_CHECK` / `UPCOMING_BILL_ALERT` — Balance dips near upcoming scheduled debit/bill.
- `LARGE_SPEND` — Single debit significantly above customer's 30-day baseline.
- `ROUTINE_TRANSACTION` — General debit/credit used for budget digest or autosave nudges.

### Candidate Next Best Actions (`ActionCode`)
| Action | Category | Requires Marketing Consent | Quiet Hours Bypass | Trigger Scenarios |
|---|---|---|---|---|
| `LOW_BALANCE_BILL_ALERT` | `servicing` | No (`consent_servicing`) | Yes (critical liquidity) | Balance < upcoming bill |
| `LARGE_SPEND_VERIFY` | `servicing` | No (`consent_servicing`) | Yes (fraud/anomaly alert) | Debit >= 3x baseline or anomaly >= 0.75 |
| `AUTOPAY_SETUP_NUDGE` | `servicing` | No (`consent_servicing`) | No | Recurring bill near due date without autopay |
| `SALARY_SWEEP_SAVINGS` | `marketing` | Yes (`consent_marketing`) | No | Salary credit + low liquidity stress |
| `FD_TOPUP_OFFER` | `marketing` | Yes (`consent_marketing`) | No | High surplus + high savings propensity |
| `SPEND_BUDGET_INSIGHT` | `servicing` | No (`consent_servicing`) | No | High monthly spend velocity |
