import { afterEach, describe, expect, it, vi } from "vitest";

// Isolate these tests from the developer's real .env: api/lib/env imports
// "dotenv/config", which would re-populate variables (e.g. SESSION_SECRET)
// from the local .env file on every fresh module import and break the
// "missing variable" scenarios.
vi.mock("dotenv/config", () => ({}));

describe("production environment validation", () => {
  const configureProduction = () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example.invalid/mintral";
    process.env.APP_ID = "test-app";
    process.env.KIMI_AUTH_URL = "https://auth.example.test";
    process.env.KIMI_OPEN_URL = "https://api.example.test";
    process.env.OAUTH_REDIRECT_URI = "https://app.example.test/api/oauth/callback";
  };
  afterEach(() => {
    delete process.env.NODE_ENV;
    delete process.env.DATABASE_URL;
    delete process.env.KIMI_CLIENT_SECRET;
    delete process.env.SESSION_SECRET;
    delete process.env.APP_ID;
    delete process.env.KIMI_AUTH_URL;
    delete process.env.KIMI_OPEN_URL;
    delete process.env.OAUTH_REDIRECT_URI;
    delete process.env.CORS_ORIGIN;
    vi.resetModules();
  });

  it("fails fast when SESSION_SECRET is missing", async () => {
    configureProduction();
    process.env.KIMI_CLIENT_SECRET = "oauth-client-secret-with-at-least-32-chars";
    await expect(import("../lib/env")).rejects.toThrow(/SESSION_SECRET/);
  });

  it("fails fast when the OAuth client secret is missing", async () => {
    configureProduction();
    process.env.SESSION_SECRET = "session-secret-with-at-least-32-characters";
    await expect(import("../lib/env")).rejects.toThrow(/KIMI_CLIENT_SECRET/);
  });

  it("accepts a provider-issued OAuth secret regardless of its length", async () => {
    configureProduction();
    process.env.KIMI_CLIENT_SECRET = "provider-secret";
    process.env.SESSION_SECRET = "session-secret-with-at-least-32-characters";
    await expect(import("../lib/env")).resolves.toBeDefined();
  });

  it("rejects insecure OAuth endpoints in production", async () => {
    configureProduction();
    process.env.KIMI_CLIENT_SECRET = "oauth-client-secret-with-at-least-32-chars";
    process.env.SESSION_SECRET = "session-secret-with-at-least-32-characters";
    process.env.KIMI_AUTH_URL = "http://auth.example.test";
    await expect(import("../lib/env")).rejects.toThrow(/KIMI_AUTH_URL must use HTTPS/);
  });

  it("rejects wildcard CORS in production", async () => {
    configureProduction();
    process.env.KIMI_CLIENT_SECRET = "oauth-client-secret-with-at-least-32-chars";
    process.env.SESSION_SECRET = "session-secret-with-at-least-32-characters";
    process.env.CORS_ORIGIN = "https://app.example.test,*";
    await expect(import("../lib/env")).rejects.toThrow(/CORS_ORIGIN cannot contain/);
  });
});
