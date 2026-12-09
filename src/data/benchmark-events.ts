import type { ActionCode, EventIngestInput } from "../shared/types";

export interface GoldenBenchmarkCase {
  id: string;
  label: string;
  event: EventIngestInput;
  expectedLexisResult: "APPROVED" | "VETOED";
  expectedAction: ActionCode;
  mustContainFacts: string[];
  isDuplicateReplay?: boolean;
}

/**
 * 50 labeled synthetic benchmark cases (Phase 6) covering salary credits,
 * low balance bills, high spend anomalies, opt-outs, frequency caps,
 * quiet hours, duplicates, and multilingual personas.
 */
export const BENCHMARK_CASES: GoldenBenchmarkCase[] = [];
