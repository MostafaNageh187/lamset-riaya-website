import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type Express } from 'express'
import helmet from 'helmet'
import type { Logger } from 'pino'
import { pinoHttp } from 'pino-http'
import { isDatabaseConnected } from './config/db.js'
import type { AppEnv } from './config/env.js'
import { createLogger } from './config/logger.js'
import { createRequireAdmin } from './middleware/auth.js'
import { createErrorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'
import { createOriginCheck } from './middleware/originCheck.js'
import { createEndpointRateLimiter } from './middleware/rateLimit.js'
import { createAuthRouter } from './modules/auth/auth.routes.js'
import { createBookingsRouter } from './modules/bookings/bookings.routes.js'
import {
  createAdminServicesRouter,
  createPublicServicesRouter,
} from './modules/services/services.routes.js'
import { sendSuccess } from './utils/response.js'

export interface CreateAppOptions {
  logger?: Logger
}

export function createApp(env: AppEnv, options: CreateAppOptions = {}): Express {
  const logger = options.logger ?? createLogger(env)
  const app = express()

  app.disable('x-powered-by')
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1)
  }

  app.use(helmet())
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, false)
          return
        }
        callback(null, env.CLIENT_ORIGIN.includes(origin))
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    }),
  )
  app.use(express.json({ limit: '10kb' }))
  app.use(cookieParser())

  app.use(
    pinoHttp({
      logger,
      serializers: {
        req: (req) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
        res: (res) => ({
          statusCode: res.statusCode,
        }),
      },
    }),
  )

  const requireAdmin = createRequireAdmin(env)
  const originCheck = createOriginCheck(env.CLIENT_ORIGIN)
  const loginLimiter = createEndpointRateLimiter({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.LOGIN_RATE_LIMIT_MAX,
  })
  const bookingLimiter = createEndpointRateLimiter({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.BOOKING_RATE_LIMIT_MAX,
  })

  const v1 = express.Router()

  v1.get('/health', (_req, res) => {
    sendSuccess(res, 200, {
      status: 'ok',
      database: isDatabaseConnected() ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    })
  })

  v1.use('/auth', createAuthRouter({ env, requireAdmin, loginLimiter }))
  v1.use('/services', createPublicServicesRouter())
  v1.use(
    '/bookings',
    createBookingsRouter({ requireAdmin, originCheck, bookingLimiter }),
  )
  v1.use('/admin/services', createAdminServicesRouter(requireAdmin, originCheck))

  app.use('/api/v1', v1)

  app.use(notFoundHandler)
  app.use(createErrorHandler(logger, env.NODE_ENV === 'production'))

  return app
}
