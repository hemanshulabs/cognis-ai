/**
 * One-time / offline policy document indexer for Cloudflare Vectorize
 * (@cf/baai/bge-small-en-v1.5, 384 dims; ~50 snippets < 0.4% of Free quota).
 */
export interface PolicyIndexSummary {
  indexedCount: number;
  estimatedNeurons: number;
}

export async function indexPolicyDocs(_env: Env): Promise<PolicyIndexSummary> {
  return {
    indexedCount: 0,
    estimatedNeurons: 0,
  };
}
