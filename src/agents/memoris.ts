import type { MemorisContext } from "../shared/types";

/**
 * Stage 2 (Memoris): Loads Customer 360 state, last 15 transactions,
 * 24h/7d notification counts, 72h action cooldowns, and Vigilis action lifts
 * in a single env.DB.batch([...]) round-trip.
 */
export async function loadCustomerContext(
  _customerId: string,
  _env: Env,
): Promise<MemorisContext | null> {
  throw new Error("Memoris loadCustomerContext will be implemented in Phase 2.");
}
