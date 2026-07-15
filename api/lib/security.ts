import { Hono } from 'hono'
import { rateLimiter } from 'hono-rate-limiter'
import { logger as pinoLogger, auditLogger } from './logger'

/* ------------------------------------------------------------------ */
/*  Rate Limiting                                                     */
/* ------------------------------------------------------------------ */

export const generalRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minuto
  max: 100, // 100 requests por minuto
  standardHeaders: true,
  keyGenerator: (c) => c.req.header('x-forwarded-for') || 'anonymous',
  handler: (c) => {
    auditLogger.warn({ path: c.req.path, msg: 'Rate limit exceeded' })
    return c.json(
      { success: false, error: 'Demasiadas solicitudes. Intente mas tarde.', code: 'RATE_LIMIT' },
      429
    )
  },
})

export const aiRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minuto
  max: 10, // 10 requests por minuto para endpoints de IA
  standardHeaders: true,
  keyGenerator: (c) => c.req.header('x-forwarded-for') || 'anonymous',
  handler: (c) => {
    auditLogger.warn({ path: c.req.path, msg: 'AI rate limit exceeded' })
    return c.json(
      { success: false, error: 'Limite de solicitudes IA excedido. Maximo 10/min.', code: 'AI_RATE_LIMIT' },
      429
    )
  },
})

/* ------------------------------------------------------------------ */
/*  Security Headers (Helmet-like)                                    */
/* ------------------------------------------------------------------ */

export function securityHeaders() {
  return async (c: any, next: any) => {
    c.header('X-Content-Type-Options', 'nosniff')
    c.header('X-Frame-Options', 'DENY')
    c.header('X-XSS-Protection', '1; mode=block')
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    c.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
    c.header(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.kimi.ai https://api.openai.com https://*.kimi.ai;"
    )
    await next()
  }
}

/* ------------------------------------------------------------------ */
/*  CORS Middleware                                                   */
/* ------------------------------------------------------------------ */

export function corsMiddleware() {
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((o) => o.trim())

  return async (c: any, next: any) => {
    const origin = c.req.header('origin') || ''

    if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      c.header('Access-Control-Allow-Origin', origin)
    }

    c.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
    c.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Correlation-Id, X-Request-Id')
    c.header('Access-Control-Allow-Credentials', 'true')
    c.header('Access-Control-Expose-Headers', 'X-Correlation-Id, X-Request-Id, X-RateLimit-Limit, X-RateLimit-Remaining')

    if (c.req.method === 'OPTIONS') {
      return c.text('', 204)
    }

    await next()
  }
}

/* ------------------------------------------------------------------ */
/*  Correlation ID Middleware                                         */
/* ------------------------------------------------------------------ */

export function correlationId() {
  return async (c: any, next: any) => {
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

export function requestLogger() {
  return async (c: any, next: any) => {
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

export function validateContentType() {
  return async (c: any, next: any) => {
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

export function globalErrorHandler(err: any, c: any) {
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
    err.status || 500
  )
}
