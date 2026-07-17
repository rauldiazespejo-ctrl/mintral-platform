import * as jose from "jose";
import { env } from "../lib/env";
import type { SessionPayload } from "./types";

const JWT_ALG = "HS256";

export async function signSessionToken(
  payload: SessionPayload,
): Promise<string> {
  if (env.sessionSecret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters");
  const secret = new TextEncoder().encode(env.sessionSecret);
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: JWT_ALG })
    .setIssuedAt()
    .setIssuer(env.sessionIssuer)
    .setAudience(env.sessionAudience)
    .setExpirationTime("8h")
    .sign(secret);
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  if (!token) {
    console.warn("[session] No token provided for verification.");
    return null;
  }
  try {
    if (env.sessionSecret.length < 32) return null;
    const secret = new TextEncoder().encode(env.sessionSecret);
    const { payload } = await jose.jwtVerify(token, secret, {
      algorithms: [JWT_ALG],
      issuer: env.sessionIssuer,
      audience: env.sessionAudience,
    });
    const { unionId, clientId, organizationId } = payload;
    if (!unionId || clientId !== env.appId) {
      console.warn("[session] JWT payload missing required fields.");
      return null;
    }
    if (organizationId !== undefined && (typeof organizationId !== "number" || !Number.isInteger(organizationId) || organizationId <= 0)) {
      console.warn("[session] JWT contains an invalid organization ID.");
      return null;
    }
    return { unionId, clientId, ...(organizationId ? { organizationId } : {}) } as SessionPayload;
  } catch (error) {
    console.warn("[session] JWT verification failed:", error);
    return null;
  }
}
