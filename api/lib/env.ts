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
  appId: required("APP_ID"),
  // OAuth client secrets are issued by the provider and their length is not
  // controlled by this application. Require the credential, but do not reject
  // an otherwise valid provider-issued value based on an arbitrary length.
  appSecret: required("KIMI_CLIENT_SECRET"),
  sessionSecret: productionSecret("SESSION_SECRET"),
  sessionIssuer: process.env.SESSION_ISSUER ?? "mintral-platform",
  sessionAudience: process.env.SESSION_AUDIENCE ?? "mintral-web",
  oauthRedirectUri: process.env.OAUTH_REDIRECT_URI ?? "http://localhost:3000/api/oauth/callback",
  isProduction: process.env.NODE_ENV === "production",
  databaseUrl: required("DATABASE_URL"),
  kimiAuthUrl: required("KIMI_AUTH_URL"),
  kimiOpenUrl: required("KIMI_OPEN_URL"),
  ownerUnionId: process.env.OWNER_UNION_ID ?? "",
};

if (env.isProduction) {
  for (const [name, value] of [["KIMI_AUTH_URL", env.kimiAuthUrl], ["KIMI_OPEN_URL", env.kimiOpenUrl], ["OAUTH_REDIRECT_URI", env.oauthRedirectUri]] as const) {
    const url = new URL(value);
    if (url.protocol !== "https:") throw new Error(`${name} must use HTTPS in production`);
  }
  if ((process.env.CORS_ORIGIN ?? "").split(",").includes("*")) throw new Error("CORS_ORIGIN cannot contain * in production");
}
