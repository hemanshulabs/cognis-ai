import { z } from "zod";

export const SegmentSchema = z.enum(["salaried", "student", "sme", "hni"]);
export type Segment = z.infer<typeof SegmentSchema>;

export const LanguageSchema = z.enum(["en", "hi", "ta"]);
export type Language = z.infer<typeof LanguageSchema>;

export const EventTypeSchema = z.enum([
  "SALARY_CREDIT",
  "LOW_BALANCE_CHECK",
  "UPCOMING_BILL_ALERT",
  "LARGE_SPEND",
  "ROUTINE_TRANSACTION",
]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const ActionCodeSchema = z.enum([
  "LOW_BALANCE_BILL_ALERT",
  "LARGE_SPEND_VERIFY",
  "AUTOPAY_SETUP_NUDGE",
  "SALARY_SWEEP_SAVINGS",
  "FD_TOPUP_OFFER",
  "SPEND_BUDGET_INSIGHT",
  "NO_SEND",
]);
export type ActionCode = z.infer<typeof ActionCodeSchema>;

export const NotificationSourceSchema = z.enum([
  "gemini",
  "workers_ai",
  "ollama",
  "template",
]);
export type NotificationSource = z.infer<typeof NotificationSourceSchema>;

export const OutcomeActionSchema = z.enum(["opened", "clicked", "dismissed"]);
export type OutcomeAction = z.infer<typeof OutcomeActionSchema>;

export const EventIngestSchema = z.object({
  idempotencyKey: z.string().min(4).max(128),
  customerId: z.string().min(2).max(64),
  type: EventTypeSchema,
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().min(3).max(3).default("INR"),
  category: z.string().min(1).max(64).default("general"),
  occurredAt: z.string().min(10).max(64),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});
export type EventIngestInput = z.infer<typeof EventIngestSchema>;

export interface CustomerProfile {
  id: string;
  personaLabel: string;
  segment: Segment;
  language: Language;
  channel: string;
  consentServicing: boolean;
  consentMarketing: boolean;
  dailyCap: number;
  weeklyCap: number;
  quietHoursStart: number;
  quietHoursEnd: number;
  timezone: string;
  currentBalanceMinor: number;
  upcomingBillMinor: number;
  upcomingBillDueDate: string | null;
  avgMonthlySpendMinor: number;
}

export interface TransactionRecord {
  id: string;
  customerId: string;
  amountMinor: number;
  currency: string;
  category: string;
  direction: "debit" | "credit";
  createdAt: string;
}

export interface MemorisContext {
  customer: CustomerProfile;
  recentTransactions: TransactionRecord[];
  sentLast24h: number;
  sentLast7d: number;
  recentActions72h: ActionCode[];
  actionLifts: Partial<Record<ActionCode, number>>;
}

export interface AugurisScores {
  liquidityStress: number;
  spendAnomaly: number;
  savingsPropensity: number;
  churnRisk: number;
}

export interface ActionCandidate {
  action: Exclude<ActionCode, "NO_SEND">;
  category: "servicing" | "marketing";
  requiresMarketingConsent: boolean;
  bypassQuietHours: boolean;
  baseScore: number;
  vigilisLift: number;
  finalScore: number;
  rationale: string;
}

export interface LexisDecision {
  approved: boolean;
  reasons: string[];
}

export interface SourceFacts {
  allowedNumbers: string[];
  allowedDates: string[];
  currency: string;
}

export interface SanitizedPromptContext {
  segment: Segment;
  language: Language;
  action: Exclude<ActionCode, "NO_SEND">;
  eventType: EventType;
  eventAmountFormatted: string;
  balanceFormatted: string;
  billAmountFormatted: string | null;
  billDueDate: string | null;
  policySnippet: string | null;
  sourceFacts: SourceFacts;
}

export interface QueueEventMessage {
  eventId: string;
  traceId: string;
}

export interface PipelineTrace {
  traceId: string;
  eventId: string;
  stages: {
    sensis: { deduplicated: boolean; latencyMs: number };
    memoris?: { txnCount: number; sentLast24h: number; sentLast7d: number; latencyMs: number };
    auguris?: { scores: AugurisScores; latencyMs: number };
    arbis?: { candidates: ActionCandidate[]; latencyMs: number };
    lexis?: {
      evaluations: Array<{ action: ActionCode; approved: boolean; reasons: string[] }>;
      selectedAction: ActionCode;
      latencyMs: number;
    };
    nuntis?: {
      source: NotificationSource;
      validationPassed: boolean;
      validationErrors: string[];
      piiBlocked: boolean;
      latencyMs: number;
    };
  };
}

export interface QuotaSnapshot {
  dateUtc: string;
  geminiRequests: { used: number; cap: number };
  workersAiNeurons: { used: number; cap: number };
  queueOps: { used: number; cap: number };
}
