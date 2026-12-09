import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { verifyBearerToken } from "../src/worker/middleware/auth";
import { buildGeminiRequestBody } from "../src/llm/gemini";
import { containsPotentialPii } from "../src/llm/verifier";

describe("Phase 0: Workers runtime, D1 migrations, Auth & Guardrail baseline", () => {
  it("responds healthy from Hono inside workerd", async () => {
    const response = await exports.default.fetch("http://localhost/api/health");
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      service: string;
      environment: string;
    };
    expect(body.ok).toBe(true);
    expect(body.service).toBe("cognis-ai");
  });

  it("applies D1 migrations and returns daily quota snapshot", async () => {
    const tables = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    ).all<{ name: string }>();

    const names = tables.results.map((row: { name: string }) => row.name);
    expect(names).toContain("customers");
    expect(names).toContain("events");
    expect(names).toContain("decisions");
    expect(names).toContain("notifications");
    expect(names).toContain("outcomes");
    expect(names).toContain("action_performance");
    expect(names).toContain("quota_usage");
    expect(names).toContain("policy_docs");

    const quotaRes = await exports.default.fetch("http://localhost/api/admin/quotas");
    expect(quotaRes.status).toBe(200);
  });

  it("verifies Bearer tokens via Web Crypto timing-safe comparison", async () => {
    expect(await verifyBearerToken("Bearer secret-123", "secret-123")).toBe(true);
    expect(await verifyBearerToken("Bearer wrong", "secret-123")).toBe(false);
    expect(await verifyBearerToken(undefined, "secret-123")).toBe(false);

    const unauthorized = await exports.default.fetch("http://localhost/api/events", {
      method: "POST",
      body: JSON.stringify({}),
    });
    expect(unauthorized.status).toBe(401);
  });

  it("builds Gemini 3.5 Flash-Lite payloads without forbidden penalty parameters and detects PII", () => {
    const payload = buildGeminiRequestBody("Draft a concise balance alert.");
    const genConfig = payload.generationConfig as Record<string, unknown>;
    expect(genConfig.frequencyPenalty).toBeUndefined();
    expect(genConfig.presencePenalty).toBeUndefined();
    expect(genConfig.thinkingConfig).toEqual({
      thinkingLevel: "minimal",
      includeThoughts: false,
    });

    expect(containsPotentialPii("Email test@example.com")).toBe(true);
    expect(containsPotentialPii("Acct 123456789012")).toBe(true);
    expect(containsPotentialPii("Salaried balance INR 4,200")).toBe(false);
  });
});
