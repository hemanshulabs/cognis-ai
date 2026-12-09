# Cognis AI: Project Plan

## 1. Goal
Replace generic banking notifications with messages based on each customer's profile, transactions and account events. Build the demo entirely on free tiers.

## 2. Architecture
Cognis (parent orchestrator) runs a fixed pipeline:

`Event → Sensis → Memoris → Auguris → Arbis → Lexis → Nuntis → Vigilis`

| Agent | Job | Implementation |
|---|---|---|
| Sensis | Ingest, validate, deduplicate events | Code |
| Memoris | Customer 360 profile and history | D1 queries |
| Auguris | Churn and propensity scores | Rules first, model later |
| Arbis | Rank next best actions | Scoring code |
| Lexis | Consent, eligibility, frequency caps | Code only, can veto |
| Nuntis | Write and deliver the message | LLM with template fallback |
| Vigilis | Track outcomes, feed back | Code |

If Lexis rejects the top action, try the next one. If none pass, send nothing.

## 3. Stack
| Layer | Choice |
|---|---|
| API and orchestration | Cloudflare Workers + Hono (TypeScript) |
| Database | D1 |
| Async events | Queues |
| Primary LLM | Gemini 3.5 Flash-Lite (free tier) |
| Fallback | Workers AI, then fixed template |
| Local development | Ollama |
| RAG (optional) | Vectorize, for policy and product documents only |
| Delivery (demo) | In-app notification feed |

## 4. Free-tier limits (checked 8 Dec 2026, recheck before the demo)
| Service | Limit |
|---|---|
| Workers | 100,000 requests/day, 10 ms CPU per request |
| D1 | 5M rows read, 100,000 written per day |
| Queues | 10,000 operations/day, 24-hour retention |
| Workers AI | 10,000 neurons/day |
| Gemini | Per project, see AI Studio |
| Vectorize | Sources conflict on free access, check dashboard |

## 5. LLM rules
- One `generateMessage()` interface; provider set by environment variable.
- Send only the fields needed, never names or account numbers.
- Check amounts and dates in the output against source data.
- On error, rate limit or failed check, use the template.
- Synthetic data only. Gemini free-tier prompts may train Google's models.

## 6. Data model
| Table | Key fields |
|---|---|
| customers | id, segment, language, channel, consent |
| transactions | id, customer_id, amount, category, created_at |
| events | id (unique), customer_id, type, payload, status |
| decisions | id, event_id, action, score, lexis_result, reason |
| notifications | id, decision_id, text, source (llm/template), latency_ms |
| outcomes | id, notification_id, opened, clicked, dismissed |

## 7. Build phases
| Phase | Work | Done when |
|---|---|---|
| 1 | Schema, synthetic data, event API | An event is stored once |
| 2 | Memoris, Auguris, Arbis, Lexis | Correct decisions without an LLM |
| 3 | Nuntis with LLM and fallback | Message appears in the feed |
| 4 | Queues, Vigilis | Outcomes change later ranking |
| 5 | Benchmarks, dashboard | One command produces results |
| 6 | Demo polish | 3 scenarios run end to end |

Demo scenarios: salary credit, low balance before a bill, unusually large spend.

## 8. Benchmarks
Use 50 synthetic events with expected outcomes, including opt-out, frequency cap and duplicates.

| Metric | Target |
|---|---|
| Compliance violations | 0 |
| Factual errors in sent messages | 0 |
| Decision accuracy | 85% or higher |
| Message quality (manual, 1–5) | 4 or higher, compared with a generic baseline |
| Latency, event to notification | p95 under 5 s |
| LLM calls per notification | 1 or fewer |
| Fallback rate | Under 10% |

Targets are starting goals. Results are synthetic tests, not proof of real engagement.

## 9. Risks
| Risk | Mitigation |
|---|---|
| LLM rate limits | Fallback chain, templates, spaced test runs |
| 10 ms CPU limit | Keep each step small, split work through Queues |
| Wrong figures in messages | Output validation |
| Demo-day outage | Record a backup video |

## 10. Beyond the demo
Real banking use needs paid infrastructure, security review, audit logs and regulatory compliance (for India, check RBI rules and the DPDP Act).
