import { EventIngestSchema, type EventIngestInput } from "../shared/types";

export interface SensisIngestResult {
  accepted: boolean;
  deduplicated: boolean;
  eventId: string;
  input: EventIngestInput;
}

/**
 * Stage 1 (Sensis): Validates event payloads with Zod >= 4.5.0 and deduplicates
 * atomically in D1 using INSERT ... ON CONFLICT(idempotency_key) DO NOTHING.
 */
export function parseIncomingEvent(raw: unknown): EventIngestInput {
  return EventIngestSchema.parse(raw);
}
