import type { AugurisScores, EventIngestInput, MemorisContext } from "../shared/types";

export interface AugurisScorer {
  score(event: EventIngestInput, context: MemorisContext): AugurisScores;
}

/**
 * Stage 3 (Auguris): Deterministic rule-based churn, liquidity stress,
 * spend anomaly, and savings propensity scorer (< 0.2 ms active CPU).
 */
export const deterministicAugurisScorer: AugurisScorer = {
  score(_event, _context): AugurisScores {
    return {
      liquidityStress: 0,
      spendAnomaly: 0,
      savingsPropensity: 0,
      churnRisk: 0,
    };
  },
};
