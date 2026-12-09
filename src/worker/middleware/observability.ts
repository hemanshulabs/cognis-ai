import type { MiddlewareHandler } from "hono";

export interface LogRecord {
  level: "info" | "warn" | "error";
  traceId: string;
  stage: string;
  message: string;
  eventId?: string;
  latencyMs?: number;
  meta?: Record<string, string | number | boolean>;
}

export function emitLog(record: LogRecord): void {
  const payload = JSON.stringify({
    ts: new Date().toISOString(),
    ...record,
  });

  if (record.level === "error") {
    console.error(payload);
  } else {
    console.log(payload);
  }
}

export interface AppVariables {
  traceId: string;
}

export const requestObservabilityMiddleware: MiddlewareHandler<{
  Bindings: Env;
  Variables: AppVariables;
}> = async (c, next) => {
  const traceId = c.req.header("X-Trace-Id") ?? crypto.randomUUID();
  const startedAt = Date.now();

  c.set("traceId", traceId);
  c.header("X-Request-Id", traceId);

  await next();

  emitLog({
    level: c.res.status >= 500 ? "error" : "info",
    traceId,
    stage: "http",
    message: `${c.req.method} ${c.req.path}`,
    latencyMs: Date.now() - startedAt,
    meta: { status: c.res.status },
  });
};
