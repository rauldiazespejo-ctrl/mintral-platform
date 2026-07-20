import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import * as jose from "jose";
import * as cookie from "cookie";
import { env } from "../lib/env";
import { getSessionCookieOptions } from "../lib/cookies";
import { Session } from "../../contracts/constants";
import { Errors } from "../../contracts/errors";
import { signSessionToken, verifySessionToken } from "./session";
import { users as kimiUsers } from "./platform";
import { findUserByUnionId, getDefaultOrganizationMembership, getOrganizationMembership, upsertUser } from "../queries/users";
import type { TokenResponse } from "./types";
import { timingSafeEqual } from "node:crypto";

function validOAuthState(actual: string | undefined, expected: string | undefined): boolean {
  if (!actual || !expected) return false;
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

async function exchangeAuthCode(
  code: string,
  redirectUri: string,
): Promise<TokenResponse> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: env.appId,
    redirect_uri: redirectUri,
    client_secret: env.appSecret,
  });

  const resp = await fetch(`${env.kimiAuthUrl}/api/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Token exchange failed (${resp.status}): ${text}`);
  }

  return resp.json() as Promise<TokenResponse>;
}

// Lazy initialization: an empty KIMI_AUTH_URL must not crash module loading
// (which would take down the whole backend in local development). In
// production env.ts already guarantees a valid HTTPS URL.
let jwks: ReturnType<typeof jose.createRemoteJWKSet> | null = null;

function getJwks(): ReturnType<typeof jose.createRemoteJWKSet> {
  if (!jwks) {
    jwks = jose.createRemoteJWKSet(
      new URL(`${env.kimiAuthUrl}/api/.well-known/jwks.json`),
    );
  }
  return jwks;
}

export function oauthConfigured(): boolean {
  return Boolean(env.kimiAuthUrl && env.appId);
}

async function verifyAccessToken(
  accessToken: string,
): Promise<{ userId: string; clientId: string }> {
  const { payload } = await jose.jwtVerify(accessToken, getJwks());
  const userId = payload.user_id as string;
  const clientId = payload.client_id as string;
  if (!userId) {
    throw new Error("user_id missing from access token");
  }
  if (!clientId || clientId !== env.appId) {
    throw new Error("OAuth access token was issued for a different client");
  }
  return { userId, clientId };
}

export async function authenticateRequest(headers: Headers) {
  const cookies = cookie.parse(headers.get("cookie") || "");
  const token = cookies[Session.cookieName];
  if (!token) {
    console.warn("[auth] No session cookie found in request.");
    throw Errors.forbidden("Invalid authentication token.");
  }
  const claim = await verifySessionToken(token);
  if (!claim) {
    throw Errors.forbidden("Invalid authentication token.");
  }
  const user = await findUserByUnionId(claim.unionId);
  if (!user) {
    throw Errors.forbidden("User not found. Please re-login.");
  }
  const membership = claim.organizationId
    ? await getOrganizationMembership(user.id, claim.organizationId)
    : await getDefaultOrganizationMembership(user.id);
  if (!membership) throw Errors.forbidden("No organization membership found.");
  return { user, organizationId: membership.organizationId, organizationRole: membership.role };
}

export function createOAuthStartHandler() {
  return (c: Context) => {
    if (!oauthConfigured()) {
      return c.json({ error: "OAuth no configurado: defina KIMI_AUTH_URL y APP_ID" }, 503);
    }
    const state = crypto.randomUUID();
    const options = getSessionCookieOptions(c.req.raw.headers);
    setCookie(c, Session.oauthStateCookieName, state, {
      ...options,
      maxAge: Session.oauthStateMaxAgeSeconds,
    });
    const url = new URL(`${env.kimiAuthUrl}/api/oauth/authorize`);
    url.searchParams.set("client_id", env.appId);
    url.searchParams.set("redirect_uri", env.oauthRedirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "profile");
    url.searchParams.set("state", state);
    return c.redirect(url.toString(), 302);
  };
}

export function createOAuthCallbackHandler() {
  return async (c: Context) => {
    if (!oauthConfigured()) {
      return c.json({ error: "OAuth no configurado: defina KIMI_AUTH_URL y APP_ID" }, 503);
    }
    const code = c.req.query("code");
    const state = c.req.query("state");
    const error = c.req.query("error");
    const errorDescription = c.req.query("error_description");

    if (error) {
      if (error === "access_denied") {
        return c.redirect("/login?error=access_denied", 302);
      }
      return c.json(
        { error, error_description: errorDescription },
        400,
      );
    }

    const expectedState = getCookie(c, Session.oauthStateCookieName);
    deleteCookie(c, Session.oauthStateCookieName, getSessionCookieOptions(c.req.raw.headers));
    if (!code || !validOAuthState(state, expectedState)) {
      return c.json({ error: "Invalid OAuth state" }, 400);
    }

    try {
      const tokenResp = await exchangeAuthCode(code, env.oauthRedirectUri);
      const { userId } = await verifyAccessToken(tokenResp.access_token);
      const userProfile = await kimiUsers.getProfile(tokenResp.access_token);
      if (!userProfile) {
        throw new Error("Failed to fetch user profile from Kimi Open");
      }

      const user = await upsertUser({
        unionId: userId,
        name: userProfile.name,
        avatar: userProfile.avatar_url,
        lastSignInAt: new Date(),
      });
      const membership = await getDefaultOrganizationMembership(user.id);
      if (!membership) throw new Error("No organization membership available after login");

      const token = await signSessionToken({
        unionId: userId,
        clientId: env.appId,
        organizationId: membership.organizationId,
      });

      const cookieOpts = getSessionCookieOptions(c.req.raw.headers);
      setCookie(c, Session.cookieName, token, {
        ...cookieOpts,
        maxAge: Session.maxAgeMs / 1000,
      });

      return c.redirect("/", 302);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      return c.json({ error: "OAuth callback failed" }, 500);
    }
  };
}

export { exchangeAuthCode, verifyAccessToken };
