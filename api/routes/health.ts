import { Hono } from 'hono'
import { getDb } from '../queries/connection'

const health = new Hono()

/* ------------------------------------------------------------------ */
/*  GET /health  — Liveness probe                                     */
/* ------------------------------------------------------------------ */

health.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    uptime: Math.round(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
  })
})

/* ------------------------------------------------------------------ */
/*  GET /ready  — Readiness probe (incluye DB)                        */
/* ------------------------------------------------------------------ */

health.get('/ready', async (c) => {
  let dbOk = false
  let dbLatency = 0

  try {
    const start = performance.now()
    const db = getDb()
    await db.execute('SELECT 1')
    dbLatency = Math.round(performance.now() - start)
    dbOk = true
  } catch {
    dbOk = false
  }

  const status = dbOk ? 200 : 503
  const body = {
    status: dbOk ? 'ready' : 'not_ready',
    checks: {
      database: { status: dbOk ? 'up' : 'down', latencyMs: dbLatency },
    },
    timestamp: new Date().toISOString(),
  }

  return c.json(body, status)
})

/* ------------------------------------------------------------------ */
/*  GET /live  — Liveness check simple                                */
/* ------------------------------------------------------------------ */

health.get('/live', (c) => {
  return c.json({ status: 'alive', timestamp: new Date().toISOString() })
})

/* ------------------------------------------------------------------ */
/*  GET /health/detailed  — Health detallado con métricas             */
/* ------------------------------------------------------------------ */

health.get('/health/detailed', async (c) => {
  let dbOk = false
  let dbLatency = 0

  try {
    const start = performance.now()
    const db = getDb()
    await db.execute('SELECT 1')
    dbLatency = Math.round(performance.now() - start)
    dbOk = true
  } catch {
    dbOk = false
  }

  const memUsage = process.memoryUsage()

  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    uptime: Math.round(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    memory: {
      rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB',
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB',
      external: Math.round(memUsage.external / 1024 / 1024) + ' MB',
    },
    database: {
      status: dbOk ? 'up' : 'down',
      latencyMs: dbLatency,
    },
  })
})

export default health
