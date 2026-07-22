import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { correlationId, corsMiddleware, globalErrorHandler, securityHeaders, validateContentType } from "../lib/security";

function createTestApp() {
  process.env.CORS_ORIGIN = "https://allowed.example";
  const app = new Hono();
  app.onError(globalErrorHandler);
  app.use(correlationId());
  app.use(securityHeaders());
  app.use(corsMiddleware());
  app.use(validateContentType());
  app.get("/ok", (c) => c.json({ ok: true }));
  app.post("/echo", async (c) => c.json(await c.req.json()));
  app.get("/error", () => { throw new Error("sensitive detail"); });
  return app;
}

describe("HTTP security middleware", () => {
  it("sets security and correlation headers", async () => {
    const response = await createTestApp().request("/ok");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("content-security-policy")).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(response.headers.get("content-security-policy")).toContain("font-src 'self' data:");
    expect(response.headers.get("x-correlation-id")).toBeTruthy();
  });

  it("preserves a supplied correlation ID", async () => {
    const response = await createTestApp().request("/ok", { headers: { "x-correlation-id": "trace-123" } });
    expect(response.headers.get("x-correlation-id")).toBe("trace-123");
  });

  it("allows only configured CORS origins", async () => {
    const allowed = await createTestApp().request("/ok", { headers: { origin: "https://allowed.example" } });
    const denied = await createTestApp().request("/ok", { headers: { origin: "https://evil.example" } });
    expect(allowed.headers.get("access-control-allow-origin")).toBe("https://allowed.example");
    expect(denied.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("handles preflight without a response body", async () => {
    const response = await createTestApp().request("/echo", { method: "OPTIONS", headers: { origin: "https://allowed.example" } });
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("rejects unsupported mutation content types", async () => {
    const response = await createTestApp().request("/echo", { method: "POST", headers: { "content-type": "text/plain" }, body: "data" });
    expect(response.status).toBe(415);
  });

  it("accepts JSON mutation bodies", async () => {
    const response = await createTestApp().request("/echo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: 1 }) });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ value: 1 });
  });

  it("does not disclose internal errors in production", async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const response = await createTestApp().request("/error");
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
    expect(response.status).toBe(500);
    const body = await response.json() as { error: string; correlationId: string; stack?: string };
    expect(body.error).toBe("Error interno del servidor");
    expect(body.correlationId).toBeTruthy();
    expect(body.stack).toBeUndefined();
  });
});
