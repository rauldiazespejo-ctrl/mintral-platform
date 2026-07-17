import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'

const database = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('../queries/connection', () => ({
  getDb: vi.fn(() => database),
}))

describe('Health endpoint', () => {
  let healthRouter: Awaited<typeof import('../routes/health')['default']>

  beforeAll(async () => {
    const mod = await import('../routes/health')
    healthRouter = mod.default
  })

  beforeEach(() => {
    database.execute.mockReset().mockResolvedValue(undefined)
  })

  it('should have a GET /health route defined', () => {
    expect(healthRouter).toBeDefined()
    expect(healthRouter.routes.length).toBeGreaterThan(0)

    const healthRoute = healthRouter.routes.find(r => r.path === '/health')
    expect(healthRoute).toBeDefined()
    expect(healthRoute!.method).toBe('GET')
  })

  it('GET /health should return 200 with status ok', async () => {
    const res = await healthRouter.request('/health')
    expect(res.status).toBe(200)

    const body = await res.json()
    expect(body).toMatchObject({
      status: 'ok',
    })
    expect(body).toHaveProperty('timestamp')
    expect(body).toHaveProperty('version')
    expect(body).toHaveProperty('uptime')
    expect(body).toHaveProperty('environment')
  })

  it('GET /live should return 200 with status alive', async () => {
    const res = await healthRouter.request('/live')
    expect(res.status).toBe(200)

    const body = await res.json()
    expect(body).toMatchObject({ status: 'alive' })
    expect(body).toHaveProperty('timestamp')
  })

  it('GET /ready reports a working database', async () => {
    const res = await healthRouter.request('/ready')
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ status: 'ready', checks: { database: { status: 'up' } } })
  })

  it('GET /ready fails when the database is unavailable', async () => {
    database.execute.mockRejectedValueOnce(new Error('offline'))
    const res = await healthRouter.request('/ready')
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ status: 'not_ready', checks: { database: { status: 'down' } } })
  })

  it('GET /health/detailed includes process metrics and database state', async () => {
    const res = await healthRouter.request('/health/detailed')
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ status: 'ok', database: { status: 'up' }, memory: expect.objectContaining({ rss: expect.stringMatching(/ MB$/) }) })
  })
})
