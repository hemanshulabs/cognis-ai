import { Hono } from "hono";
import type { QueueEventMessage } from "../shared/types";
import { emitLog, requestObservabilityMiddleware, type AppVariables } from "./middleware/observability";
import { eventsRoutes } from "./routes/events";
import { notificationsRoutes } from "./routes/notifications";
import { customersRoutes } from "./routes/customers";
import { scenariosRoutes } from "./routes/scenarios";
import { adminRoutes } from "./routes/admin";

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

app.use("/api/*", requestObservabilityMiddleware);

app.get("/api/health", (c) => {
  return c.json({
    ok: true,
    service: "cognis-ai",
    environment: c.env.ENVIRONMENT,
    llmProvider: c.env.LLM_PROVIDER,
    ragEnabled: String(c.env.ENABLE_RAG) === "true",
    timestamp: new Date().toISOString(),
  });
});

app.route("/api/events", eventsRoutes);
app.route("/api/notifications", notificationsRoutes);
app.route("/api/customers", customersRoutes);
app.route("/api/scenarios", scenariosRoutes);
app.route("/api/admin", adminRoutes);

app.onError((error, c) => {
  const traceId = c.get("traceId") ?? crypto.randomUUID();
  emitLog({
    level: "error",
    traceId,
    stage: "http",
    message: error instanceof Error ? error.message : "Unhandled Worker error",
  });
  return c.json({ error: "Internal server error", traceId }, 500);
});

function parseQueueEventMessage(raw: unknown): QueueEventMessage | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.eventId !== "string" || typeof record.traceId !== "string") {
    return null;
  }
  return { eventId: record.eventId, traceId: record.traceId };
}

export default {
  fetch: app.fetch,

  async queue(batch: MessageBatch<unknown>, env: Env): Promise<void> {
    const isDlq = batch.queue.endsWith("-dlq");

    for (const msg of batch.messages) {
      const payload = parseQueueEventMessage(msg.body);
      const traceId = payload?.traceId ?? crypto.randomUUID();
      try {
        if (isDlq && payload) {
          await env.DB.prepare(
            "UPDATE events SET status = 'dead_letter', processed_at = ? WHERE id = ?",
          )
            .bind(new Date().toISOString(), payload.eventId)
            .run();
        }
        emitLog({
          level: "info",
          traceId,
          stage: isDlq ? "queue_dlq" : "queue",
          message: isDlq ? "Recorded DLQ message state" : "Queue batch scaffold acknowledged",
          ...(payload ? { eventId: payload.eventId } : {}),
        });
        msg.ack();
      } catch (error) {
        emitLog({
          level: "error",
          traceId,
          stage: isDlq ? "queue_dlq" : "queue",
          message: error instanceof Error ? error.message : "Queue message processing failed",
          ...(payload ? { eventId: payload.eventId } : {}),
        });
        if (isDlq || !payload) {
          msg.ack();
        } else {
          msg.retry();
        }
      }
    }
  },

  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const traceId = crypto.randomUUID();
    const cutoffIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    try {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM outcomes WHERE updated_at < ?").bind(cutoffIso),
        env.DB.prepare("DELETE FROM notifications WHERE created_at < ?").bind(cutoffIso),
        env.DB.prepare("DELETE FROM decisions WHERE created_at < ?").bind(cutoffIso),
        env.DB.prepare("DELETE FROM events WHERE created_at < ?").bind(cutoffIso),
      ]);
      emitLog({
        level: "info",
        traceId,
        stage: "cron",
        message: `Completed 30-day retention cleanup for ${controller.cron}`,
      });
    } catch (error) {
      emitLog({
        level: "error",
        traceId,
        stage: "cron",
        message: error instanceof Error ? error.message : "Scheduled cleanup failed",
      });
    }
  },
} satisfies ExportedHandler<Env>;
