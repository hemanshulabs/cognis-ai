---
name: cognis-pipeline-dev
description: Guides safe implementation or modification of any stage in the Cognis 7-agent pipeline (Sensis, Memoris, Auguris, Arbis, Lexis, Nuntis, Vigilis) and Hono Worker endpoints. Use when writing agent code, prompts, or D1 queries.
---

# Cognis Pipeline Development Skill

## Required Pre-Read
- [`.agent/architecture/01-pipeline-agents.md`](../../architecture/01-pipeline-agents.md)
- [`.agent/architecture/02-data-model-d1.md`](../../architecture/02-data-model-d1.md)
- [`.agent/architecture/03-llm-rag-fallbacks.md`](../../architecture/03-llm-rag-fallbacks.md)

## Non-Negotiable Implementation Rules
1. **Stage Separation:** Never merge deterministic `Lexis` veto rules into `Nuntis` prompts, and never call any LLM before `Lexis` returns `APPROVED`.
2. **Integer Money:** Represent currency values as integer minor units (`amount_minor`) in D1 and scoring logic.
3. **Zero-PII DTOs:** Pass only `SanitizedPromptContext` to `generateMessage()`; never pass names, emails, phones, or account numbers.
4. **Gemini 3.5 Flash-Lite Payload:** Use `thinkingLevel: "minimal"`, `includeThoughts: false`, and never pass `frequencyPenalty` or `presencePenalty`.
5. **Factual Verification:** Always run `src/llm/verifier.ts` on LLM outputs and fall back immediately to localized templates on any mismatch.
6. **Generated Types:** Run `npx wrangler types` whenever `wrangler.jsonc` bindings change; never edit `Env` manually.
