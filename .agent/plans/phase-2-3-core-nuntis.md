# Phase 2 & Phase 3 Execution Plan: Deterministic Core & Nuntis Guardrails

## Phase 2: Deterministic Core (`Memoris -> Auguris -> Arbis -> Lexis`)

### Objectives
- Execute Customer 360 retrieval, behavioral scoring, Next Best Action ranking, and compliance veto evaluation purely in deterministic code (`< 1.5 ms` active CPU, `0` LLM calls).

### Files to Create
- `src/agents/memoris.ts` — Single `env.DB.batch([...])` loader (4 bounded queries: profile, last 15 txns + aggregates, 24h/7d notification counts + 72h recent actions, Vigilis `action_performance`).
- `src/agents/auguris.ts` — Pure scoring module implementing `AugurisScorer` interface (`liquidityStress`, `spendAnomaly`, `savingsPropensity`, `churnRisk` in `[0, 1]`).
- `src/agents/arbis.ts` — Generates eligible `ActionCandidate[]` and ranks by `baseEventRelevance * augurisPropensity * vigilisLiftMultiplier`.
- `src/agents/lexis.ts` — Hard compliance gate checking `consent_servicing`, `consent_marketing`, 24h/7d frequency caps, 72h same-action promo cooldown, and local timezone quiet hours (`Intl.DateTimeFormat`).
- `src/orchestrator/cognis.ts` — Coordinates `Memoris -> Auguris -> Arbis -> Lexis` candidate fallback loop; emits `NO_SEND` audit record if all candidates are vetoed.
- `tests/auguris-arbis-lexis.test.ts`.

### Phase 2 Exit Criteria
- Opted-out customers never receive marketing actions (`0` compliance violations).
- Frequency-capped and quiet-hour non-critical actions either fall back to an eligible secondary action or log `NO_SEND` with `0` LLM calls.

---

## Phase 3: `Nuntis`, Zero-PII Guardrail, Factual Verifier & Optional RAG

### Objectives
- Build a unified, quota-safe `generateMessage()` abstraction with strict PII exclusion, numeric/date fact verification, and automatic fallback (`Gemini -> Workers AI -> Template`).

### Files to Create
- `src/llm/provider.ts` — Unified `generateMessage()` router, D1 `quota_usage` circuit breaker (85% daily cap), and timeout/fallback chain.
- `src/llm/gemini.ts` — `gemini-3.5-flash-lite` REST client (`thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }`, `3.2s` `AbortSignal.timeout`, no penalty fields).
- `src/llm/workers-ai.ts` — `env.AI.run("@cf/meta/llama-3.2-3b-instruct", ...)` with estimated Neuron accounting.
- `src/llm/ollama.ts` — Local Ollama client for zero-cost dev iteration.
- `src/llm/templates.ts` — Audited multilingual templates (`en`, `hi`, `ta`) keyed by `ActionCode`.
- `src/llm/verifier.ts` — Extracts currency numbers, percentages, and dates; verifies 100% match against `sourceFacts`; blocks disallowed claims and `> 280` char messages.
- `src/rag/indexer.ts` & `src/rag/retriever.ts` — Optional Vectorize (`cognis-policy-rag`, `@cf/baai/bge-small-en-v1.5`) retrieval with automatic D1 `policy_docs` fallback when `ENABLE_RAG !== "true"` or running offline.
- `src/agents/nuntis.ts` — Allowlist DTO projection, regex PII pre-flight scanner, `generateMessage()`, verifier execution, D1 `notifications` persistence.
- `tests/nuntis-verifier.test.ts`.

### Phase 3 Exit Criteria
- PII strings injected into test fixtures are blocked before outbound fetch.
- Simulated LLM outputs with altered rupee/dollar amounts or dates are rejected by `verifier.ts` and replaced seamlessly by the localized verified template (`validation_passed = 0`, `source = "template"`).
