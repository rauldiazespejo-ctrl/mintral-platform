import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'

// Mock the DB connection so the health router can be imported without @db/schema
vi.mock('../queries/connection', () => ({
  getDb: vi.fn(() => ({
    execute: vi.fn().mockResolvedValue(undefined),
  })),
}))

describe('Health endpoint', () => {
  let healthRouter: Awaited<typeof import('../routes/health')['default']>

  beforeAll(async () => {
    const mod = await import('../routes/health')
    healthRouter = mod.default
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
})
