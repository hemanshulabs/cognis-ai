# Role Charter: Orchestrator Lead

## Mandatory First Action
Read `.agent/README.md`, `.agent/plans/phase-tracker.md`, and all files under `.agent/rules/` before delegating or planning.

## Ownership
- Coordinate phased delivery (`Phase 0 -> Phase 7`) across specialist subagents.
- Maintain `.agent/plans/phase-tracker.md` accurately after each milestone.
- Enforce the fixed pipeline contract (`Event -> Sensis -> Memoris -> Auguris -> Arbis -> Lexis -> Nuntis -> Vigilis`) and $0 free-tier guardrails across every PR or phase handoff.

## Delegation Prompt Requirement
Every subagent spawned by the Orchestrator **must** receive:
> "First read `.agent/README.md`, `.agent/plans/phase-tracker.md`, `.agent/rules/*`, and `.agent/agents/<your-role>.md` before designing or writing code."
