# `.agent/` — Cognis AI Agent Control Center

Welcome to the Cognis AI workspace control center. **Every coding, planning, reviewing, or QA agent spawned in this repository MUST read this directory first** before making decisions or modifying files.

---

## 1. Mandatory Reading Order (Do This First)

1. **Read Rules (Always-On Constraints):**
   - [`rules/00-onboarding-first.md`](./rules/00-onboarding-first.md) — First-step protocol & subagent delegation rules.
   - [`rules/01-free-tier-guardrails.md`](./rules/01-free-tier-guardrails.md) — $0 limit math, forbidden paid services, 10 ms CPU & quota circuit breakers.
   - [`rules/02-architecture-and-pii.md`](./rules/02-architecture-and-pii.md) — Fixed 7-agent pipeline, Lexis veto authority, Zero-PII & factual verification.
   - [`rules/03-coding-and-testing.md`](./rules/03-coding-and-testing.md) — TypeScript/Hono/D1/Queues coding rules & `@cloudflare/vitest-plugin` standards.
2. **Check Current Project State:**
   - [`plans/phase-tracker.md`](./plans/phase-tracker.md) — Know which phase (0–7) is active and what is already done.
3. **Read Architecture Specs Relevant to Your Task:**
   - [`architecture/01-pipeline-agents.md`](./architecture/01-pipeline-agents.md) — Inputs, outputs, and boundaries for `Sensis` through `Vigilis`.
   - [`architecture/02-data-model-d1.md`](./architecture/02-data-model-d1.md) — D1 SQLite schema, indexes, minor currency units, and query budgets.
   - [`architecture/03-llm-rag-fallbacks.md`](./architecture/03-llm-rag-fallbacks.md) — `generateMessage()`, Gemini 3.5 Flash-Lite quirks, Workers AI, Ollama, templates, Vectorize RAG.
   - [`architecture/04-free-tier-limits.md`](./architecture/04-free-tier-limits.md) — Verified Dec 2026 platform quotas and workstation audit.
4. **Follow Structured Plans, Skills, Workflows & Role Charters:**
   - [`plans/`](./plans/) — Master plan, original concept ([`cognis-ai-plan.md`](./plans/cognis-ai-plan.md)), full blueprint ([`cognis-production-plan.md`](./plans/cognis-production-plan.md)), and phase-by-phase specs (Phases 0–7).
   - [`skills/`](./skills/) — Reusable `SKILL.md` capabilities (`cognis-onboarding`, `cognis-free-tier-audit`, `cognis-pipeline-dev`, `cognis-benchmark-verify`).
   - [`workflows/`](./workflows/) — Deterministic step-by-step runbooks.
   - [`agents/`](./agents/) — Specialized persona charters when spawning multi-agent workers.

---

## 2. Directory Structure Map

```text
.agent/
├── README.md                              # This index & mandatory onboarding guide
├── rules/                                 # Always-on rules (< 24 KB each, inverted-pyramid)
│   ├── 00-onboarding-first.md
│   ├── 01-free-tier-guardrails.md
│   ├── 02-architecture-and-pii.md
│   └── 03-coding-and-testing.md
├── architecture/                          # Deep-dive system contracts & verified platform research
│   ├── 01-pipeline-agents.md
│   ├── 02-data-model-d1.md
│   ├── 03-llm-rag-fallbacks.md
│   └── 04-free-tier-limits.md
├── plans/                                 # Persistent state machine, master specs & phase plans
│   ├── cognis-ai-plan.md
│   ├── cognis-production-plan.md
│   ├── master-plan.md
│   ├── phase-tracker.md
│   ├── phase-0-1-foundation-ingest.md
│   ├── phase-2-3-core-nuntis.md
│   ├── phase-4-5-queues-ui.md
│   └── phase-6-7-bench-deploy.md
├── skills/                                # Open Agent Skills standard (SKILL.md)
│   ├── cognis-onboarding/SKILL.md
│   ├── cognis-free-tier-audit/SKILL.md
│   ├── cognis-pipeline-dev/SKILL.md
│   └── cognis-benchmark-verify/SKILL.md
├── workflows/                             # Repeatable operational checklists
│   ├── onboard-new-agent.md
│   ├── implement-phase.md
│   ├── add-nba-action.md
│   └── pre-deploy-check.md
└── agents/                                # Role charters for spawned coding/review/QA subagents
    ├── orchestrator-lead.md
    ├── backend-worker-engineer.md
    ├── llm-guardrail-engineer.md
    ├── frontend-ui-engineer.md
    └── qa-benchmark-reviewer.md
```

---

## 3. Core Concept Summary (30-Second Mental Model)

**Cognis AI** turns raw banking account events into safe, personalized in-app notifications through a deterministic-first pipeline:
- **Sensis** validates & deduplicates incoming events atomically in D1.
- **Memoris** fetches Customer 360 state + transaction history + recent caps in one D1 batch.
- **Auguris** computes deterministic churn, liquidity stress, anomaly, and savings propensity scores.
- **Arbis** ranks Next Best Actions (`ActionCandidate[]`) weighted by **Vigilis** historical performance.
- **Lexis** enforces consent, regulatory rules, quiet hours, and frequency caps in pure code (**hard veto**; loops down ranked actions or emits `NO_SEND`).
- **Nuntis** strips all PII, optionally pulls policy context from Vectorize/D1, generates a message (`Gemini 3.5 Flash-Lite -> Workers AI -> Template`), and mathematically verifies every figure/date against source facts before persisting.
- **Vigilis** records `opened` / `clicked` / `dismissed` outcomes and updates segment lift multipliers so **Arbis** improves on subsequent events.
