import type { SanitizedPromptContext } from "../shared/types";
import type { LlmAdapterResult } from "./provider";

export const WORKERS_AI_TEXT_MODEL = "@cf/meta/llama-3.2-3b-instruct";

export async function generateWithWorkersAi(
  _ctx: SanitizedPromptContext,
  _ai: Ai,
): Promise<LlmAdapterResult> {
  throw new Error("Workers AI fallback adapter will be implemented in Phase 3.");
}
