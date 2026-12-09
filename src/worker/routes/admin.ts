import { Hono } from "hono";
import type { AppVariables } from "../middleware/observability";
import { requireBearerSecret } from "../middleware/auth";

export const adminRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminRoutes.get("/quotas", async (c) => {
  const dateUtc = new Date().toISOString().slice(0, 10);
  const { results } = await c.env.DB.prepare(
    "SELECT resource, used_count FROM quota_usage WHERE date_utc = ?",
  )
    .bind(dateUtc)
    .all<{ resource: string; used_count: number }>();

  const usageMap = new Map(results.map((r) => [r.resource, r.used_count]));

  return c.json({
    dateUtc,
    geminiRequests: {
      used: usageMap.get("gemini_requests") ?? 0,
      cap: Number(c.env.GEMINI_DAILY_CAP),
    },
    workersAiNeurons: {
      used: usageMap.get("workers_ai_neurons") ?? 0,
      cap: Number(c.env.WORKERS_AI_NEURON_CAP),
    },
    queueOps: {
      used: usageMap.get("queue_ops") ?? 0,
      cap: Number(c.env.QUEUE_DAILY_OP_CAP),
    },
  });
});

adminRoutes.post(
  "/benchmarks/run",
  requireBearerSecret((env) => env.ADMIN_TOKEN),
  async (c) => {
    return c.json(
      {
        status: "not_implemented",
        phaseTarget: "Phase 6 (50-event benchmark runner)",
        traceId: c.get("traceId"),
      },
      501,
    );
  },
);
