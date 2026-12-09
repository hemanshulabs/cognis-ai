import type { OutcomeAction } from "../shared/types";

export interface VigilisOutcomeUpdate {
  notificationId: string;
  action: OutcomeAction;
  updatedLiftMultiplier: number;
}

/**
 * Stage 7 (Vigilis): Records open/click/dismiss outcomes and atomically updates
 * action_performance.lift_multiplier (clamped [0.5, 1.5]) to feed back into Arbis.
 */
export async function recordNotificationOutcome(
  _notificationId: string,
  _outcome: OutcomeAction,
  _env: Env,
): Promise<VigilisOutcomeUpdate> {
  throw new Error("Vigilis recordNotificationOutcome will be implemented in Phase 4.");
}
