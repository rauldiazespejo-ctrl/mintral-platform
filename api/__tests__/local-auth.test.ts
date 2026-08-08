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
  it("verifies the configured scrypt password", async () => {
    const hash = passwordHash("a-secure-administrator-password");
    await expect(verifyScryptPassword("a-secure-administrator-password", hash)).resolves.toBe(true);
    await expect(verifyScryptPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("requires both the exact email and password", async () => {
    process.env.ADMIN_EMAIL = "owner@example.com";
    process.env.ADMIN_PASSWORD_HASH = passwordHash("a-secure-administrator-password");
    await expect(verifyLocalCredentials("OWNER@example.com", "a-secure-administrator-password")).resolves.toBe(true);
    await expect(verifyLocalCredentials("other@example.com", "a-secure-administrator-password")).resolves.toBe(false);
    await expect(verifyLocalCredentials("owner@example.com", "wrong-password")).resolves.toBe(false);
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
