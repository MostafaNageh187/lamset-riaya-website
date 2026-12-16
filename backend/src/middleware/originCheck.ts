import type { RequestHandler } from 'express'
import { ApiError, ERROR_CODES } from '../utils/apiError.js'

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * Enforces an exact Origin header match against allowed CLIENT_ORIGIN values
 * for cookie-authenticated state-changing admin requests.
 */
export function createOriginCheck(allowedOrigins: readonly string[]): RequestHandler {
  const allowedSet = new Set(allowedOrigins)

  return (req, _res, next) => {
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      next()
      return
    }

    const originHeader = req.get('origin')
    if (!originHeader) {
      next(
        new ApiError(
          403,
          ERROR_CODES.FORBIDDEN_ORIGIN,
          'Origin header is required for state-changing admin requests',
        ),
      )
      return
    }

    let normalizedOrigin: string
    try {
      normalizedOrigin = new URL(originHeader).origin
    } catch {
      next(new ApiError(403, ERROR_CODES.FORBIDDEN_ORIGIN, 'Invalid Origin header'))
      return
    }

    if (!allowedSet.has(normalizedOrigin)) {
      next(new ApiError(403, ERROR_CODES.FORBIDDEN_ORIGIN, 'Origin is not allowed'))
      return
    }

    next()
  }
}
