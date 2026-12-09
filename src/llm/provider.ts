import type { NotificationSource, SanitizedPromptContext } from "../shared/types";

export interface GeneratedMessage {
  title: string;
  text: string;
  source: NotificationSource;
  latencyMs: number;
  validationPassed: boolean;
  validationErrors: string[];
  piiBlocked: boolean;
}

export interface LlmAdapterResult {
  title: string;
  text: string;
  source: NotificationSource;
  estimatedNeurons?: number;
}

/**
 * Unified generateMessage() boundary controlled by env.LLM_PROVIDER.
 * Enforces Zero-PII sanitization, quota circuit breakers (85% daily cap),
 * automatic fallback (Gemini -> Workers AI -> Localized Template),
 * and deterministic factual verification.
 */
export async function generateMessage(
  _ctx: SanitizedPromptContext,
  _env: Env,
): Promise<GeneratedMessage> {
  throw new Error("Unified generateMessage() provider router will be implemented in Phase 3.");
}
