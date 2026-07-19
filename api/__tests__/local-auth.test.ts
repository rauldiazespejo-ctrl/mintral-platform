import { scryptSync } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { getAuthMethods, verifyLocalCredentials, verifyScryptPassword } from "../local-auth";

function passwordHash(password: string) {
  const salt = Buffer.from("00112233445566778899aabbccddeeff", "hex");
  return `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;
}

afterEach(() => {
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD_HASH;
  delete process.env.APP_ID;
  delete process.env.KIMI_CLIENT_SECRET;
  delete process.env.KIMI_AUTH_URL;
});

describe("local administrator authentication", () => {
  it("verifies the configured scrypt password", () => {
    const hash = passwordHash("a-secure-administrator-password");
    expect(verifyScryptPassword("a-secure-administrator-password", hash)).toBe(true);
    expect(verifyScryptPassword("wrong-password", hash)).toBe(false);
  });

  it("requires both the exact email and password", () => {
    process.env.ADMIN_EMAIL = "owner@example.com";
    process.env.ADMIN_PASSWORD_HASH = passwordHash("a-secure-administrator-password");
    expect(verifyLocalCredentials("OWNER@example.com", "a-secure-administrator-password")).toBe(true);
    expect(verifyLocalCredentials("other@example.com", "a-secure-administrator-password")).toBe(false);
    expect(verifyLocalCredentials("owner@example.com", "wrong-password")).toBe(false);
  });

  it("does not advertise placeholder OAuth credentials", () => {
    process.env.ADMIN_EMAIL = "owner@example.com";
    process.env.ADMIN_PASSWORD_HASH = passwordHash("a-secure-administrator-password");
    process.env.APP_ID = "test";
    process.env.KIMI_CLIENT_SECRET = "test";
    process.env.KIMI_AUTH_URL = "https://test";
    expect(getAuthMethods()).toEqual({ local: true, oauth: false });
  });
});
