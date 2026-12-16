import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit'
import { ERROR_CODES } from '../utils/apiError.js'

export interface RateLimitConfig {
  windowMs: number
  max: number
}

export function createEndpointRateLimiter(config: RateLimitConfig): RateLimitRequestHandler {
  return rateLimit({
    windowMs: config.windowMs,
    max: config.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
          message: 'Too many requests, please try again later',
        },
      })
    },
  })
}
