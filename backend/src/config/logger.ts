import pino, { type Logger } from 'pino'
import type { AppEnv } from './env.js'

const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.jwt',
  '*.secret',
  '*.name',
  '*.phone',
  '*.notes',
  '*.email',
  'password',
  'passwordHash',
  'token',
  'name',
  'phone',
  'notes',
  'email',
]

export function createLogger(env: Pick<AppEnv, 'NODE_ENV' | 'LOG_LEVEL'>): Logger {
  return pino({
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    redact: {
      paths: REDACTED_PATHS,
      censor: '[REDACTED]',
    },
    base: {
      service: 'lamset-riaya-api',
      env: env.NODE_ENV,
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  })
}
