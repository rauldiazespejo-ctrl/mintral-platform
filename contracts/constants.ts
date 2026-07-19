export const Session = {
  cookieName: "kimi_sid",
  maxAgeMs: 8 * 60 * 60 * 1000,
  oauthStateCookieName: "mintral_oauth_state",
  oauthStateMaxAgeSeconds: 10 * 60,
} as const;

export const ErrorMessages = {
  unauthenticated: "Authentication required",
  insufficientRole: "Insufficient permissions",
} as const;

export const Paths = {
  login: "/login",
  authConfig: "/api/auth/config",
  localLogin: "/api/auth/login",
  oauthStart: "/api/oauth/start",
  oauthCallback: "/api/oauth/callback",
} as const;
