import type { SanitizedPromptContext } from "../shared/types";
import type { LlmAdapterResult } from "./provider";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

/**
 * Builds the Gemini 3.5 Flash-Lite REST request body following verified API rules:
 * - thinkingConfig: { thinkingLevel: "minimal", includeThoughts: false }
 * - Never sends frequencyPenalty or presencePenalty (causes API error)
 * - Final item in contents always has role: "user"
 */
export function buildGeminiRequestBody(promptText: string): Record<string, unknown> {
  return {
    contents: [
      {
        role: "user",
        parts: [{ text: promptText }],
      },
    ],
    generationConfig: {
      thinkingConfig: {
        thinkingLevel: "minimal",
        includeThoughts: false,
      },
      maxOutputTokens: 160,
    },
  };
}

export async function generateWithGemini(
  _ctx: SanitizedPromptContext,
  _apiKey: string,
  _endpointOverride?: string,
): Promise<LlmAdapterResult> {
  void GEMINI_ENDPOINT;
  throw new Error("Gemini 3.5 Flash-Lite adapter will be implemented in Phase 3.");
}
