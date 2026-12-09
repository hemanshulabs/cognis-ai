import { Hono } from "hono";
import type { AppVariables } from "../middleware/observability";

export const customersRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

customersRoutes.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, persona_label, segment, language, channel, consent_servicing, consent_marketing, daily_cap, weekly_cap, current_balance_minor, upcoming_bill_minor, upcoming_bill_due_date FROM customers ORDER BY id ASC LIMIT 50",
  ).all();

  return c.json({ customers: results });
});
