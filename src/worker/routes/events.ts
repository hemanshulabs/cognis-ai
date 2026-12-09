import { Hono } from "hono";
import type { AppVariables } from "../middleware/observability";
import { requireBearerSecret } from "../middleware/auth";

export const eventsRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

eventsRoutes.post(
  "/",
  requireBearerSecret((env) => env.INGEST_API_KEY),
  async (c) => {
    return c.json(
      {
        status: "not_implemented",
        phaseTarget: "Phase 1 (Sensis ingestion & Queue enqueue)",
        traceId: c.get("traceId"),
      },
      501,
    );
  },
);

eventsRoutes.get("/:id", async (c) => {
  const eventId = c.req.param("id");
  const row = await c.env.DB.prepare(
    "SELECT id, customer_id, type, status, created_at, processed_at FROM events WHERE id = ?",
  )
    .bind(eventId)
    .first();

  if (!row) {
    return c.json({ error: "Event not found" }, 404);
  }

  return c.json({ event: row });
});
