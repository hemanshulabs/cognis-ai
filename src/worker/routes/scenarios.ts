import { Hono } from "hono";
import type { AppVariables } from "../middleware/observability";
import { requireBearerSecret } from "../middleware/auth";

export const scenariosRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

scenariosRoutes.post(
  "/seed",
  requireBearerSecret((env) => env.ADMIN_TOKEN),
  async (c) => {
    return c.json(
      {
        status: "not_implemented",
        phaseTarget: "Phase 1 (Synthetic customer & policy seeding)",
        traceId: c.get("traceId"),
      },
      501,
    );
  },
);
