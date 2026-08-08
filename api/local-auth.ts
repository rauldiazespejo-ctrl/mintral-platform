import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import { z } from "zod";
import { Session } from "../contracts/constants";

const scryptAsync = promisify(scrypt);
import { env } from "./lib/env";
import { getSessionCookieOptions } from "./lib/cookies";
import { auditLogger } from "./lib/logger";
import { signSessionToken } from "./kimi/session";
import { getDefaultOrganizationMembership, upsertUser } from "./queries/users";

const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(12).max(256),
});

// Compare SHA-256 digests so the comparison length does not leak the
// configured email's length (timingSafeEqual requires equal-length buffers).
function safeEqual(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left).digest();
  const rightDigest = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

// Async scrypt keeps the (intentionally expensive) KDF off the event loop;
// the sync variant would block every concurrent request for ~100ms per login.
export async function verifyScryptPassword(password: string, encodedHash: string): Promise<boolean> {
  const [algorithm, saltHex, hashHex] = encodedHash.split("$");
  if (algorithm !== "scrypt" || !saltHex || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, "hex");
    if (expected.length !== 64) return false;
    const actual = (await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length)) as Buffer;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function verifyLocalCredentials(email: string, password: string): Promise<boolean> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const configuredHash = process.env.ADMIN_PASSWORD_HASH ?? "";
  const passwordMatches = await verifyScryptPassword(password, configuredHash);
  return Boolean(configuredEmail && configuredHash)
    && safeEqual(email.trim().toLowerCase(), configuredEmail)
    && passwordMatches;
}

function oauthConfigured(): boolean {
  const appId = process.env.APP_ID?.trim() ?? "";
  const secret = process.env.KIMI_CLIENT_SECRET?.trim() ?? "";
  const placeholder = /^(test|demo|changeme|placeholder)$/i;
  if (!appId || !secret || placeholder.test(appId) || placeholder.test(secret)) return false;
  try {
    return new URL(process.env.KIMI_AUTH_URL ?? "").hostname !== "test";
  } catch {
    return false;
  }
}

export function getAuthMethods() {
  return {
    local: Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH),
    oauth: oauthConfigured(),
  };
}

export function createAuthConfigHandler() {
  return (c: Context) => c.json(getAuthMethods());
}

export function createLocalLoginHandler() {
  return async (c: Context) => {
    if (!getAuthMethods().local) return c.json({ error: "Acceso local no configurado" }, 503);
    const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success || !(await verifyLocalCredentials(parsed.data.email, parsed.data.password))) {
      auditLogger.warn({ msg: "Local administrator login rejected" });
      return c.json({ error: "Correo o contraseña incorrectos" }, 401);
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const user = await upsertUser({
      unionId: `local:${normalizedEmail}`,
      name: process.env.ADMIN_NAME?.trim() || "Administrador Mintral",
      email: normalizedEmail,
      role: "admin",
      lastSignInAt: new Date(),
    });
    const membership = await getDefaultOrganizationMembership(user.id);
    if (!membership) throw new Error("Administrator organization could not be created");

    const token = await signSessionToken({
      unionId: user.unionId,
      clientId: env.appId,
      organizationId: membership.organizationId,
    });
    setCookie(c, Session.cookieName, token, {
      ...getSessionCookieOptions(c.req.raw.headers),
      maxAge: Session.maxAgeMs / 1000,
    });
    auditLogger.info({ userId: user.id, organizationId: membership.organizationId, msg: "Local administrator login succeeded" });
    return c.json({ success: true });
  };
}
