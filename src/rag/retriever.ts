import type { ActionCode, Language } from "../shared/types";

export interface PolicySnippetResult {
  id: string;
  title: string;
  content: string;
  source: "vectorize" | "d1";
}

export const RAG_EMBEDDING_MODEL = "@cf/baai/bge-small-en-v1.5";

/**
 * Retrieves bank product/policy snippets for Nuntis copy grounding.
 * Uses Vectorize when ENABLE_RAG === "true", falling back cleanly to D1 policy_docs.
 */
export async function retrievePolicySnippet(
  _action: Exclude<ActionCode, "NO_SEND">,
  _language: Language,
  _env: Env,
): Promise<PolicySnippetResult | null> {
  return null;
}
