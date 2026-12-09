import type { MiddlewareHandler } from "hono";

/**
 * Constant-time comparison over fixed-length SHA-256 hashes of Bearer tokens.
 */
export async function verifyBearerToken(
  providedHeader: string | undefined,
  expectedSecret: string | undefined,
): Promise<boolean> {
  if (!providedHeader || !expectedSecret) {
    return false;
  }

  const prefix = "Bearer ";
  if (!providedHeader.startsWith(prefix)) {
    return false;
  }

  const token = providedHeader.slice(prefix.length).trim();
  if (token.length === 0) {
    return false;
  }

  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(token)),
    crypto.subtle.digest("SHA-256", encoder.encode(expectedSecret)),
  ]);

  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

export function requireBearerSecret(
  secretSelector: (env: Env) => string | undefined,
): MiddlewareHandler<{ Bindings: Env }> {
  return async (c, next) => {
    const expected = secretSelector(c.env);
    const provided = c.req.header("Authorization");
    const authorized = await verifyBearerToken(provided, expected);

    if (!authorized) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    await next();
  };
}
