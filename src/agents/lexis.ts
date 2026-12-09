import type {
  ActionCandidate,
  LexisDecision,
  MemorisContext,
} from "../shared/types";

/**
 * Stage 5 (Lexis): Zero-LLM compliance gate with hard veto authority.
 * Evaluates consent, daily/weekly frequency caps, 72h action cooldowns,
 * and customer-timezone quiet hours.
 */
export function evaluateCompliance(
  _candidate: ActionCandidate,
  _context: MemorisContext,
  _nowUtc: Date = new Date(),
): LexisDecision {
  return {
    approved: false,
    reasons: ["Lexis compliance rules will be implemented in Phase 2."],
  };
}
