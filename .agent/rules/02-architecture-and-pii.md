---
description: Enforces the fixed 7-agent Cognis pipeline, deterministic Lexis veto authority, Zero-PII outbound boundary, and numeric/date factual verification.
trigger: always_on
---

# Rule 02: Pipeline Architecture, Compliance & Zero-PII

## Fixed Pipeline Order
Cognis **MUST** execute stages in this exact sequence:
`Event -> Sensis -> Memoris -> Auguris -> Arbis -> Lexis -> Nuntis -> Vigilis`

- **Do not** bypass `Lexis` or let an LLM decide eligibility, compliance, or action selection.
- **Do not** let `Nuntis` call an LLM before `Lexis` returns `APPROVED` for a candidate action. If all `Arbis` candidates are vetoed by `Lexis`, persist `NO_SEND` and perform **0 LLM calls**.

## Zero-PII Outbound Rule (Critical for Gemini Free Tier)
Prompts sent to Google AI Studio's free tier may be logged or used by Google to improve models.
1. **Synthetic Data Only:** Never ingest or seed real customer records, real phone numbers, real emails, or real bank account numbers.
2. **Allowlist DTO Projection:** `Nuntis` must construct prompts using a strict allowlist (`segment`, `language`, `action`, `eventAmountFormatted`, `balanceFormatted`, `billAmountFormatted`, `billDueDate`, `policySnippet`).
3. **Pre-Flight PII Scanner:** Reject and strip any outbound prompt matching email, phone number, or 9–18 digit account number patterns before calling `fetch()`.

## Mandatory Factual & Compliance Verification
Every LLM-generated notification body **MUST** pass deterministic verification in `src/llm/verifier.ts` before persistence:
- Extract all numbers, currency amounts, percentages, and dates from the generated output.
- Verify **100% presence** against the event/profile `sourceFacts` and retrieved `policySnippet`.
- Reject prohibited financial claims (`guaranteed returns`, `risk-free`, credential requests) or lengths exceeding channel bounds (`> 280` chars).
- **On any failure, timeout, or 429:** Immediately substitute the curated localized fallback template (`source = "template"`) and record `validation_passed = 0`.
