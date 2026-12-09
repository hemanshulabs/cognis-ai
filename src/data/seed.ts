/**
 * Deterministic seeded PRNG synthetic customers, transactions & policy docs.
 * Zero real customer PII — safe for Google AI Studio Free Tier.
 */
export interface SeedSummary {
  customersSeeded: number;
  transactionsSeeded: number;
  policyDocsSeeded: number;
}

export async function seedSyntheticDatabase(_env: Env): Promise<SeedSummary> {
  throw new Error("Synthetic dataset seeder will be implemented in Phase 1.");
}
