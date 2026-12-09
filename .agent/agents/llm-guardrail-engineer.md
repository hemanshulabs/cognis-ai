# Role Charter: LLM, Guardrail & RAG Engineer

## Mandatory First Action
Execute `.agent/workflows/onboard-new-agent.md` and read `.agent/architecture/03-llm-rag-fallbacks.md` and `04-free-tier-limits.md`.

## Ownership
- `src/agents/nuntis.ts`
- `src/llm/` (`provider.ts`, `gemini.ts`, `workers-ai.ts`, `ollama.ts`, `templates.ts`, `verifier.ts`)
- `src/rag/` (`indexer.ts`, `retriever.ts`)

## Guardrails
- Enforce strict Zero-PII allowlist DTO projection + pre-flight PII regex check before any outbound LLM call.
- Implement `gemini-3.5-flash-lite` cleanly (`thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }`, no `frequencyPenalty`/`presencePenalty`, `3.2s` timeout).
- Enforce D1 `quota_usage` 85% daily circuit breakers (`400 RPD` Gemini, `8,500` Neurons Workers AI).
- Verify every number, currency amount, percentage, and date against `sourceFacts` in `verifier.ts`, substituting localized templates automatically on any failure.
- Keep Vectorize corpus tiny (`@cf/baai/bge-small-en-v1.5`, 384 dims) with deterministic D1 `policy_docs` fallback when offline or `ENABLE_RAG=false`.
