import { Hono } from "hono";
import type { AppVariables } from "../middleware/observability";

export const notificationsRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

notificationsRoutes.get("/", async (c) => {
  const customerId = c.req.query("customerId");

  const stmt = customerId
    ? c.env.DB.prepare(
        "SELECT id, decision_id, customer_id, action, title, text, source, latency_ms, validation_passed, created_at FROM notifications WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50",
      ).bind(customerId)
    : c.env.DB.prepare(
        "SELECT id, decision_id, customer_id, action, title, text, source, latency_ms, validation_passed, created_at FROM notifications ORDER BY created_at DESC LIMIT 50",
      );

  const { results } = await stmt.all();
  return c.json({ notifications: results });
});

notificationsRoutes.post("/:id/outcome", async (c) => {
  return c.json(
    {
      status: "not_implemented",
      notificationId: c.req.param("id"),
      phaseTarget: "Phase 4 (Vigilis feedback loop)",
      traceId: c.get("traceId"),
    },
    501,
  );
});
