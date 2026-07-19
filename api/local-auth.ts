import { scryptSync, timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import { isNull } from "drizzle-orm";
import { z } from "zod";
import { projects } from "../db/schema";
import { Session } from "../contracts/constants";
import { env } from "./lib/env";
import { getSessionCookieOptions } from "./lib/cookies";
import { auditLogger } from "./lib/logger";
import { signSessionToken } from "./kimi/session";
import { getDb } from "./queries/connection";
import { getDefaultOrganizationMembership, upsertUser } from "./queries/users";

const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(12).max(256),
});

function safeEqual(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function verifyScryptPassword(password: string, encodedHash: string): boolean {
  const [algorithm, saltHex, hashHex] = encodedHash.split("$");
  if (algorithm !== "scrypt" || !saltHex || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, "hex");
    if (expected.length !== 64) return false;
    const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function verifyLocalCredentials(email: string, password: string): boolean {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const configuredHash = process.env.ADMIN_PASSWORD_HASH ?? "";
  const passwordMatches = verifyScryptPassword(password, configuredHash);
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
    if (!parsed.success || !verifyLocalCredentials(parsed.data.email, parsed.data.password)) {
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

    // The legacy production database predates organizations. Only the configured
    // owner account may claim those deliberately unassigned records.
    await getDb().update(projects)
      .set({ organizationId: membership.organizationId, updatedAt: new Date() })
      .where(isNull(projects.organizationId));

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
