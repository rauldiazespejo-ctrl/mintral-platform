import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const validSecret = "test-session-secret-with-at-least-32-characters";

describe("session security", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.SESSION_SECRET = validSecret;
    process.env.APP_ID = "test-client";
    process.env.SESSION_ISSUER = "mintral-test";
    process.env.SESSION_AUDIENCE = "mintral-test-web";
  });

  afterEach(() => {
    delete process.env.SESSION_SECRET;
    delete process.env.APP_ID;
    delete process.env.SESSION_ISSUER;
    delete process.env.SESSION_AUDIENCE;
  });

  it("signs and verifies a valid session", async () => {
    const { signSessionToken, verifySessionToken } = await import("../kimi/session");
    const token = await signSessionToken({ unionId: "user-1", clientId: "test-client" });
    await expect(verifySessionToken(token)).resolves.toEqual({ unionId: "user-1", clientId: "test-client" });
  });

  it("rejects a modified token", async () => {
    const { signSessionToken, verifySessionToken } = await import("../kimi/session");
    const token = await signSessionToken({ unionId: "user-1", clientId: "test-client" });
    const [header, payload, signature] = token.split(".");
    const changedSignature = `${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;
    await expect(verifySessionToken(`${header}.${payload}.${changedSignature}`)).resolves.toBeNull();
  });

  it("rejects a token for a different OAuth client", async () => {
    const { signSessionToken, verifySessionToken } = await import("../kimi/session");
    const token = await signSessionToken({ unionId: "user-1", clientId: "other-client" });
    await expect(verifySessionToken(token)).resolves.toBeNull();
  });

  it("preserves the selected organization in the signed session", async () => {
    const { signSessionToken, verifySessionToken } = await import("../kimi/session");
    const token = await signSessionToken({ unionId: "user-1", clientId: "test-client", organizationId: 42 });
    await expect(verifySessionToken(token)).resolves.toEqual({ unionId: "user-1", clientId: "test-client", organizationId: 42 });
  });

  it("refuses to sign with a weak secret", async () => {
    process.env.SESSION_SECRET = "weak";
    vi.resetModules();
    const { signSessionToken } = await import("../kimi/session");
    await expect(signSessionToken({ unionId: "user-1", clientId: "test-client" })).rejects.toThrow(/32 characters/);
  });
});
