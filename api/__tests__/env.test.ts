import { afterEach, describe, expect, it, vi } from "vitest";

describe("production environment validation", () => {
  afterEach(() => {
    delete process.env.NODE_ENV;
    delete process.env.DATABASE_URL;
    delete process.env.KIMI_CLIENT_SECRET;
    delete process.env.SESSION_SECRET;
    vi.resetModules();
  });

  it("fails fast when SESSION_SECRET is missing", async () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example.invalid/mintral";
    process.env.KIMI_CLIENT_SECRET = "oauth-client-secret-with-at-least-32-chars";
    await expect(import("../lib/env")).rejects.toThrow(/SESSION_SECRET/);
  });

  it("fails fast when the OAuth client secret is missing", async () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example.invalid/mintral";
    process.env.SESSION_SECRET = "session-secret-with-at-least-32-characters";
    await expect(import("../lib/env")).rejects.toThrow(/KIMI_CLIENT_SECRET/);
  });
});
