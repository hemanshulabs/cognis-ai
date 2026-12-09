import type {
  ActionCandidate,
  EventIngestInput,
  MemorisContext,
  NotificationSource,
} from "../shared/types";

export interface NuntisDeliveryResult {
  notificationId: string;
  title: string;
  text: string;
  source: NotificationSource;
  validationPassed: boolean;
  validationErrors: string[];
  latencyMs: number;
}

/**
 * Stage 6 (Nuntis): Projects strict Zero-PII DTO, invokes unified generateMessage(),
 * verifies numeric/date grounding against sourceFacts, and persists to D1 feed.
 */
export async function composeAndPersistNotification(
  _decisionId: string,
  _candidate: ActionCandidate,
  _event: EventIngestInput,
  _context: MemorisContext,
  _env: Env,
): Promise<NuntisDeliveryResult> {
  throw new Error("Nuntis composeAndPersistNotification will be implemented in Phase 3.");
}
