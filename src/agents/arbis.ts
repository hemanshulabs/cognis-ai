import type {
  ActionCandidate,
  AugurisScores,
  EventIngestInput,
  MemorisContext,
} from "../shared/types";

/**
 * Stage 4 (Arbis): Generates eligible Next Best Actions and ranks candidates
 * using baseEventRelevance * augurisPropensity * vigilisLiftMultiplier.
 */
export function rankNextBestActions(
  _event: EventIngestInput,
  _context: MemorisContext,
  _scores: AugurisScores,
): ActionCandidate[] {
  return [];
}
