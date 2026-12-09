# Workflow: Safely Add a New Next Best Action (NBA)

Follow every step when extending `Arbis` with a new notification action:

1. **Register Action Code:** Add the new enum value to `ActionCode` in `src/shared/types.ts`.
2. **Set Compliance Classification:** Define `category` (`'servicing' | 'marketing'`), `requiresMarketingConsent`, `bypassQuietHours`, and cooldown window in `src/agents/arbis.ts` & `src/agents/lexis.ts`.
3. **Add Ranking Rule:** Map `Auguris` signals + `Vigilis` `action_performance` lift in `src/agents/arbis.ts`.
4. **Add Policy Document:** Seed a policy entry in `policy_docs` (`src/data/seed.ts`) and re-index Vectorize if `ENABLE_RAG=true`.
5. **Add Localized Templates:** Add audited `en`, `hi`, and `ta` fallback templates in `src/llm/templates.ts`.
6. **Add Grounding Facts:** Ensure `Nuntis` supplies every number/date used by the action inside `sourceFacts`.
7. **Test & Benchmark:** Add unit tests covering eligibility, `Lexis` veto, and `verifier.ts` grounding, plus labeled golden cases in `src/data/benchmark-events.ts`.
