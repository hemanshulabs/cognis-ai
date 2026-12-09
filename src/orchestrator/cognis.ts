import type { EventIngestInput, PipelineTrace } from "../shared/types";

/**
 * Cognis Orchestrator — Fixed 7-agent sequential pipeline:
 * Event -> Sensis -> Memoris -> Auguris -> Arbis -> Lexis -> Nuntis -> Vigilis
 *
 * Full stage orchestration is wired in Phases 1–4 per
 * .agent/architecture/01-pipeline-agents.md.
 */
export interface PipelineExecutionResult {
  eventId: string;
  status: "queued" | "processed" | "vetoed" | "duplicate";
  trace: PipelineTrace;
}

export async function runCognisPipeline(
  eventId: string,
  _input: EventIngestInput,
  _env: Env,
  traceId: string = crypto.randomUUID(),
): Promise<PipelineExecutionResult> {
  return {
    eventId,
    status: "queued",
    trace: {
      traceId,
      eventId,
      stages: {
        sensis: { deduplicated: false, latencyMs: 0 },
      },
    },
  };
}
