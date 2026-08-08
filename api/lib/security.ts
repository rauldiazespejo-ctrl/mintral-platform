import { createRequire } from 'node:module'
import type { Context, MiddlewareHandler, Next } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { rateLimiter } from 'hono-rate-limiter'
import { logger as pinoLogger, auditLogger } from './logger'

// ESM-safe require for the optional Redis integration (only used when
// REDIS_URL is set; keeps the dependency out of the base install).
const require = createRequire(import.meta.url)

/* ------------------------------------------------------------------ */
/*  Rate Limiting                                                     */
/* ------------------------------------------------------------------ */

// Shared store factory: with REDIS_URL configured, limits are enforced
// cluster-wide (multi-instance / rolling deploys); otherwise each process
// keeps its own in-memory counters (single-instance deployments).
function sharedStore(windowMs: number) {
  const url = process.env.REDIS_URL
  if (!url) return undefined
  // Lazy require so local development without Redis never loads ioredis.
  const { RedisRateLimitStore } = require('./redis-store') as typeof import('./redis-store')
  return RedisRateLimitStore.shared(url, windowMs)
}

export const generalRateLimit = rateLimiter({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: true,
  store: sharedStore(60 * 1000),
  keyGenerator: (c) => clientIp(c),
  handler: (c) => {
    auditLogger.warn({ path: c.req.path, msg: 'Rate limit exceeded' })
    return c.json(
      { success: false, error: 'Demasiadas solicitudes. Intente mas tarde.', code: 'RATE_LIMIT' },
      429
    )
  },
})

export const aiRateLimit = rateLimiter({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  store: sharedStore(60 * 1000),
  keyGenerator: (c) => clientIp(c),
  handler: (c) => {
    auditLogger.warn({ path: c.req.path, msg: 'AI rate limit exceeded' })
    return c.json(
      { success: false, error: 'Limite de solicitudes IA excedido. Maximo 10/min.', code: 'AI_RATE_LIMIT' },
      429
    )
  },
})

export const authRateLimit = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  store: sharedStore(15 * 60 * 1000),
  keyGenerator: (c) => clientIp(c),
  handler: (c) => {
    auditLogger.warn({ path: c.req.path, msg: 'Authentication rate limit exceeded' })
    return c.json(
      { success: false, error: 'Demasiados intentos. Intente nuevamente en 15 minutos.', code: 'AUTH_RATE_LIMIT' },
      429
    )
  },
})

// Only trust forwarding headers when the app sits behind our own proxy
// (nginx / Cloudflare). Exposed directly, those headers are client-spoofable.
function clientIp(c: Context): string {
  if (process.env.TRUST_PROXY_HEADERS !== 'true') return 'anonymous'
  return c.req.header('cf-connecting-ip') || c.req.header('x-real-ip') || 'anonymous'
}

/* ------------------------------------------------------------------ */
/*  Security Headers (Helmet-like)                                    */
/* ------------------------------------------------------------------ */

export function securityHeaders(): MiddlewareHandler {
  return async (c: Context, next: Next) => {
    c.header('X-Content-Type-Options', 'nosniff')
    c.header('X-Frame-Options', 'DENY')
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    c.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
    // X-XSS-Protection intentionally omitted: deprecated and ignored by
    // modern browsers; CSP is the effective XSS mitigation.
    const csp = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.kimi.ai https://api.openai.com https://*.kimi.ai",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      ...(process.env.NODE_ENV === 'production' ? ['upgrade-insecure-requests'] : []),
    ].join('; ')
    c.header('Content-Security-Policy', csp)
    await next()
  }
}

/* ------------------------------------------------------------------ */
/*  CORS Middleware                                                   */
/* ------------------------------------------------------------------ */

export function corsMiddleware(): MiddlewareHandler {
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((o) => o.trim())

  return async (c: Context, next: Next) => {
    const origin = c.req.header('origin') || ''

    if (allowedOrigins.includes(origin)) {
      c.header('Access-Control-Allow-Origin', origin)
    }

    c.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
    c.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Correlation-Id, X-Request-Id')
    c.header('Access-Control-Allow-Credentials', 'true')
    c.header('Access-Control-Expose-Headers', 'X-Correlation-Id, X-Request-Id, X-RateLimit-Limit, X-RateLimit-Remaining')

    if (c.req.method === 'OPTIONS') {
      return c.body(null, 204)
    }

    await next()
  }
}

/* ------------------------------------------------------------------ */
/*  Correlation ID Middleware                                         */
/* ------------------------------------------------------------------ */

export function correlationId(): MiddlewareHandler {
  return async (c: Context, next: Next) => {
    const existing = c.req.header('x-correlation-id')
    const cid = existing || crypto.randomUUID()
    c.set('correlationId', cid)
    c.header('X-Correlation-Id', cid)
    await next()
  }
}

/* ------------------------------------------------------------------ */
/*  Request Logging Middleware                                        */
/* ------------------------------------------------------------------ */

export function requestLogger(): MiddlewareHandler {
  return async (c: Context, next: Next) => {
    const start = performance.now()
    const method = c.req.method
    const path = c.req.path

    await next()

    const duration = performance.now() - start
    const status = c.res.status
    const cid = c.get('correlationId') || 'none'
    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info'

    pinoLogger[level]({
      method,
      path,
      status,
      durationMs: Math.round(duration),
      correlationId: cid,
    })
  }
}

/* ------------------------------------------------------------------ */
/*  Content-Type Validation                                           */
/* ------------------------------------------------------------------ */

export function validateContentType(): MiddlewareHandler {
  return async (c: Context, next: Next) => {
    if (['POST', 'PUT', 'PATCH'].includes(c.req.method)) {
      const ct = c.req.header('content-type') || ''
      if (!ct.includes('application/json') && !ct.includes('multipart/form-data') && c.req.raw.body) {
        return c.json(
          { success: false, error: 'Content-Type debe ser application/json', code: 'UNSUPPORTED_MEDIA_TYPE' },
          415
        )
      }
    }
    await next()
  }
}

/* ------------------------------------------------------------------ */
/*  Error Handler Global                                              */
/* ------------------------------------------------------------------ */

export function globalErrorHandler(err: Error & { status?: ContentfulStatusCode }, c: Context) {
  const cid = c.get('correlationId') || 'none'
  const isDev = process.env.NODE_ENV !== 'production'

  pinoLogger.error({
    msg: err.message || 'Internal server error',
    stack: isDev ? err.stack : undefined,
    path: c.req.path,
    method: c.req.method,
    correlationId: cid,
  })

  return c.json(
    {
      success: false,
      error: isDev ? err.message : 'Error interno del servidor',
      correlationId: cid,
      ...(isDev && err.stack ? { stack: err.stack } : {}),
    },
    err.status ?? 500
  )
}
