import type { SanitizedPromptContext } from "../shared/types";
import type { LlmAdapterResult } from "./provider";

export async function generateWithOllama(
  _ctx: SanitizedPromptContext,
  _baseUrl: string,
  _model: string,
): Promise<LlmAdapterResult> {
  throw new Error("Local Ollama adapter will be implemented in Phase 3.");
}
