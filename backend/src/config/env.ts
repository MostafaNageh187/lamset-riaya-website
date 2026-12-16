import 'dotenv/config'
import { z } from 'zod'

const booleanStringSchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')

const originsSchema = z
  .string()
  .min(1, 'CLIENT_ORIGIN is required')
  .transform((raw, ctx) => {
    const origins = raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)

    if (origins.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'CLIENT_ORIGIN must contain at least one valid origin URL',
      })
      return z.NEVER
    }

    const normalized: string[] = []
    for (const entry of origins) {
      try {
        const parsed = new URL(entry)
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Invalid CLIENT_ORIGIN protocol: ${entry}`,
          })
          return z.NEVER
        }
        normalized.push(parsed.origin)
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid CLIENT_ORIGIN URL: ${entry}`,
        })
        return z.NEVER
      }
    }

    return normalized
  })

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    CLIENT_ORIGIN: originsSchema,
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_EXPIRES_IN: z.string().min(1).default('15m'),
    COOKIE_NAME: z.string().min(1).default('lr_admin_token'),
    COOKIE_SECURE: booleanStringSchema.optional(),
    COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
    BOOKING_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    ADMIN_SEED_EMAIL: z.string().email().optional(),
    ADMIN_SEED_PASSWORD: z.string().min(12).optional(),
  })
  .superRefine((data, ctx) => {
    const cookieSecure = data.COOKIE_SECURE ?? data.NODE_ENV === 'production'
    if (data.COOKIE_SAME_SITE === 'none' && !cookieSecure) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none',
      })
    }
  })
  .transform((data) => ({
    ...data,
    COOKIE_SECURE: data.COOKIE_SECURE ?? data.NODE_ENV === 'production',
  }))

export type AppEnv = z.infer<typeof envSchema>

export function parseEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const result = envSchema.safeParse(raw)
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ')
    throw new Error(`Invalid environment configuration: ${issues}`)
  }
  return result.data
}

let cachedEnv: AppEnv | null = null

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env)
  }
  return cachedEnv
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null
}
