# Architecture 03: LLM Providers, Zero-PII Guardrails, Factual Verifier & RAG

## 1. Unified `generateMessage()` Interface (`src/llm/provider.ts`)

All message generation flows through a single interface controlled by `env.LLM_PROVIDER` (`gemini` | `workers_ai` | `ollama` | `template`):

```text
env.LLM_PROVIDER (default prod: "gemini", local dev: "ollama", CI: "template")
  ├─> Primary Provider (e.g., Gemini 3.5 Flash-Lite, 3.2s AbortSignal timeout, D1 quota < 400 RPD)
  │     └─ on error / 429 / timeout / quota cap / fact-check failure
  ├─> Secondary Fallback: Cloudflare Workers AI (@cf/meta/llama-3.2-3b-instruct, neurons < 8,500)
  │     └─ on error / quota cap / fact-check failure
  └─> Final Guaranteed Fallback: Curated Localized Template (en / hi / ta)
```

---

## 2. Provider Specifications & Verified Quirks

### Gemini 3.5 Flash-Lite (`src/llm/gemini.ts`)
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent` (optionally proxied via Cloudflare AI Gateway URL when configured).
- **Mandatory Payload Shape:**
  - Put `thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }` and `maxOutputTokens: 160` inside `generationConfig`.
  - **NEVER** include `frequencyPenalty` or `presencePenalty` (causes API errors on `gemini-3.5-flash-lite`).
  - Do not rely on custom `temperature`, `topK`, or `topP` (ignored by this model).
  - Final turn in `contents` **must** have `"role": "user"`.
- **Quota & Privacy:** Unbilled Google AI Studio projects enforce **~15 RPM / ~250k TPM / ~500 RPD per project** (shared across keys in the project) and may log/use prompts for product improvement.

### Cloudflare Workers AI (`src/llm/workers-ai.ts`)
- **Model:** `@cf/meta/llama-3.2-3b-instruct` (4,625 input / 30,475 output Neurons per 1M tokens) or `@cf/meta/llama-3.2-1b-instruct` (2,457 input / 18,252 output Neurons per 1M tokens).
- **Budget:** 10,000 Neurons/day free (resets `00:00 UTC`). Track estimated token-to-Neuron burn in D1 `quota_usage` and short-circuit at `8,500` Neurons.
- **Gotcha:** Invoking `env.AI.run(...)` during local `wrangler dev` hits Cloudflare's remote GPU API and consumes daily Neurons. Use `LLM_PROVIDER=ollama` or `template` locally!

### Local Ollama (`src/llm/ollama.ts`)
- Calls `env.OLLAMA_BASE_URL` (e.g., `http://127.0.0.1:11434/api/chat`) during local development for zero-quota prompt iteration.

### Curated Templates (`src/llm/templates.ts`)
- Deterministic, audit-approved templates for every `ActionCode` across `en`, `hi`, and `ta`, interpolating directly from verified `sourceFacts`. Guarantees `< 1 ms` fallback and `0` factual hallucinations.

---

## 3. Zero-PII Outbound Guardrail (`src/agents/nuntis.ts`)

Before any external LLM call:
1. Build an explicit `SanitizedPromptContext` allowlist containing **only**:
   - `segment`, `language`, `action`, `eventType`
   - `formattedAmounts` (e.g., `eventAmount`, `currentBalance`, `upcomingBill`)
   - `formattedDates` (e.g., `billDueDate`)
   - `policySnippet` (optional RAG/D1 snippet)
2. Never include `customerId`, `persona_label`, names, emails, phone numbers, or account numbers.
3. Run a pre-flight regex scanner on the serialized prompt rejecting emails (`/@/`), phone-like digit sequences, or 9–18 digit bank account patterns; abort LLM call and use template if triggered.

---

## 4. Inbound Factual & Compliance Verifier (`src/llm/verifier.ts`)

Every LLM response is validated deterministically before persisting:
1. **Numeric & Currency Grounding:** Parse all numbers/currency strings (`₹`, `INR`, `$`, `%`, decimals, comma-grouped digits) in the response and assert **every value matches** an entry in `sourceFacts.allowedNumbers` (or policy rate facts).
2. **Date Grounding:** Parse all dates (`DD MMM`, `YYYY-MM-DD`, etc.) and verify against `sourceFacts.allowedDates`.
3. **Safety & Bounds:** Enforce `length <= 280` chars, non-empty output, and block prohibited compliance phrases (`guaranteed returns`, `risk-free`, OTP/PIN/password prompts).
4. **Auto-Recovery:** Any mismatch immediately discards the LLM text, substitutes the localized template (`source = "template"`), and records `validation_passed = 0`.

---

## 5. Optional Policy RAG (`src/rag/`)
- **Vectorize Index:** `cognis-policy-rag`, `384` dimensions, `cosine` metric.
- **Embedding Model:** `@cf/baai/bge-small-en-v1.5` (`1,841` Neurons per 1M input tokens).
- **Footprint:** ~50 short bank policy/product snippets = ~19,200 stored dims (**0.38%** of Vectorize's 5M stored-dim free allowance) and `< 50` Neurons one-time indexing cost.
- **Offline/Test Fallback:** When `ENABLE_RAG !== "true"` or in local Vitest runs without remote bindings, `retriever.ts` queries D1 `policy_docs` deterministically by `action` and `language`.
