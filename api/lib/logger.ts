import pino from 'pino'

const isDev = process.env.NODE_ENV !== 'production'

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: isDev
    ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss Z', ignore: 'pid,hostname' } }
    : undefined,
  base: { service: 'mintral', version: process.env.npm_package_version || '1.0.0' },
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'password', 'apiKey', 'OPENAI_API_KEY'],
    remove: true,
  },
})

export const auditLogger = logger.child({ module: 'audit' })
export const errorLogger = logger.child({ module: 'error' })
export const aiLogger = logger.child({ module: 'ai' })
export const perfLogger = logger.child({ module: 'performance' })

// Helper para loggear requests HTTP
export function logRequest(method: string, path: string, status: number, duration: number, correlationId?: string) {
  const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info'
  logger[level]({ method, path, status, durationMs: Math.round(duration), correlationId })
}

// Helper para loggear errores con contexto
export function logError(error: Error, context?: Record<string, unknown>) {
  errorLogger.error({
    msg: error.message,
    stack: isDev ? error.stack : undefined,
    ...context,
  })
}
