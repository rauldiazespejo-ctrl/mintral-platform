import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value ?? "";
}

function productionSecret(name: string, minimumLength = 32): string {
  const value = process.env[name] ?? "";
  if (process.env.NODE_ENV === "production" && value.length < minimumLength) {
    throw new Error(`${name} must be set and contain at least ${minimumLength} characters`);
  }
  return value;
}

export const env = {
  appId: process.env.APP_ID ?? "",
  appSecret: productionSecret("KIMI_CLIENT_SECRET"),
  sessionSecret: productionSecret("SESSION_SECRET"),
  sessionIssuer: process.env.SESSION_ISSUER ?? "mintral-platform",
  sessionAudience: process.env.SESSION_AUDIENCE ?? "mintral-web",
  oauthRedirectUri: process.env.OAUTH_REDIRECT_URI ?? "http://localhost:3000/api/oauth/callback",
  isProduction: process.env.NODE_ENV === "production",
  databaseUrl: required("DATABASE_URL"),
  kimiAuthUrl: process.env.KIMI_AUTH_URL ?? "",
  kimiOpenUrl: process.env.KIMI_OPEN_URL ?? "",
  ownerUnionId: process.env.OWNER_UNION_ID ?? "",
};
