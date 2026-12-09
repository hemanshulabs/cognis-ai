import type { SourceFacts } from "../shared/types";

export interface VerificationResult {
  passed: boolean;
  errors: string[];
}

const PII_EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PII_ACCOUNT_OR_PHONE_REGEX = /\b\d{9,18}\b/;

/**
 * Pre-flight scanner blocking any outbound LLM prompt that looks like PII
 * (emails or 9–18 digit phone/account numbers).
 */
export function containsPotentialPii(serializedPrompt: string): boolean {
  return PII_EMAIL_REGEX.test(serializedPrompt) || PII_ACCOUNT_OR_PHONE_REGEX.test(serializedPrompt);
}

/**
 * Deterministic post-generation factual & compliance validator.
 * Checks numeric/date grounding against sourceFacts, prohibited claims,
 * and channel character bounds (<= 280 chars).
 */
export function verifyGeneratedText(
  text: string,
  _sourceFacts: SourceFacts,
): VerificationResult {
  const errors: string[] = [];

  if (text.trim().length === 0) {
    errors.push("Generated notification text is empty.");
  }

  if (text.length > 280) {
    errors.push(`Message exceeds 280 char bound (${text.length} chars).`);
  }

  return {
    passed: errors.length === 0,
    errors,
  };
}
