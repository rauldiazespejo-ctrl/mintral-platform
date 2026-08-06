/**
 * Optional Redis-backed store for hono-rate-limiter.
 *
 * The default in-memory store scopes limits to a single process, which breaks
 * enforcement when the app runs more than one instance (horizontal scaling or
 * rolling deploys). With REDIS_URL set, all instances share the same counters.
 *
 * `ioredis` is an OPTIONAL runtime integration and is intentionally NOT a
 * declared dependency: it is only require()d when REDIS_URL is configured.
 * To enable it, run `npm install ioredis` in your deployment (keeps the base
 * install and lockfile lean).
 */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

/** Minimal subset of the ioredis API this store relies on. */
interface RedisLike {
  incr(key: string): Promise<number>
  pexpire(key: string, ms: number): Promise<number>
  keys(pattern: string): Promise<string[]>
  del(...keys: string[]): Promise<number>
  on(event: 'error', listener: (err: Error) => void): unknown
}

interface ClientRateLimitInfo {
  totalHits: number
  resetTime: Date
}

export class RedisRateLimitStore {
  private static client: RedisLike | undefined

  private constructor(
    private readonly redis: RedisLike,
    private readonly windowMs: number,
  ) {}

  /** One shared Redis connection for every rate limiter in the process. */
  static shared(url: string, windowMs: number): RedisRateLimitStore {
    if (!RedisRateLimitStore.client) {
      let RedisCtor: new (url: string, options: Record<string, unknown>) => RedisLike
      try {
        ;({ Redis: RedisCtor } = require('ioredis') as { Redis: typeof RedisCtor })
      } catch {
        throw new Error('REDIS_URL is set but the optional "ioredis" package is not installed. Run: npm install ioredis')
      }
      RedisRateLimitStore.client = new RedisCtor(url, {
        lazyConnect: false,
        maxRetriesPerRequest: 2,
        enableOfflineQueue: false,
      })
      RedisRateLimitStore.client.on('error', (err) => {
        console.error('[rate-limit] redis error', err.message)
      })
    }
    return new RedisRateLimitStore(RedisRateLimitStore.client, windowMs)
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const now = Date.now()
    const windowStart = now - (now % this.windowMs)
    const redisKey = `rl:${this.windowMs}:${windowStart}:${key}`
    const totalHits = await this.redis.incr(redisKey)
    if (totalHits === 1) {
      await this.redis.pexpire(redisKey, this.windowMs)
    }
    return { totalHits, resetTime: new Date(windowStart + this.windowMs) }
  }

  async decrement(key: string): Promise<void> {
    // Fixed-window counters expire on their own; decrement is a no-op.
    void key
  }

  async resetKey(key: string): Promise<void> {
    const pattern = `rl:${this.windowMs}:*:${key}`
    const keys = await this.redis.keys(pattern)
    if (keys.length) await this.redis.del(...keys)
  }
}
