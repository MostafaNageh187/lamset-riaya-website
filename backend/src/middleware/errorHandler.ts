import type { ErrorRequestHandler } from 'express'
import type { Logger } from 'pino'
import { ApiError, ERROR_CODES } from '../utils/apiError.js'

interface HttpLikeError {
  status?: number
  statusCode?: number
  type?: string
  name?: string
  code?: number
  keyPattern?: Record<string, unknown>
}

export function createErrorHandler(logger: Logger, isProduction: boolean): ErrorRequestHandler {
  return (err: unknown, req, res, _next) => {
    if (res.headersSent) {
      return
    }

    if (err instanceof ApiError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.fields ? { fields: err.fields } : {}),
        },
      })
      return
    }

    const httpErr = (typeof err === 'object' && err !== null ? err : {}) as HttpLikeError

    if (httpErr.type === 'entity.too.large' || httpErr.status === 413 || httpErr.statusCode === 413) {
      res.status(413).json({
        error: {
          code: ERROR_CODES.PAYLOAD_TOO_LARGE,
          message: 'Request payload exceeds maximum allowed size',
        },
      })
      return
    }

    if (err instanceof SyntaxError && (httpErr.status === 400 || httpErr.statusCode === 400)) {
      res.status(400).json({
        error: {
          code: ERROR_CODES.INVALID_JSON,
          message: 'Malformed JSON in request body',
        },
      })
      return
    }

    if (httpErr.name === 'CastError') {
      res.status(400).json({
        error: {
          code: ERROR_CODES.INVALID_ID,
          message: 'Invalid identifier format',
        },
      })
      return
    }

    if (httpErr.code === 11000) {
      const duplicateKey = httpErr.keyPattern ? Object.keys(httpErr.keyPattern)[0] : undefined
      res.status(409).json({
        error: {
          code:
            duplicateKey === 'slug'
              ? ERROR_CODES.SLUG_ALREADY_EXISTS
              : ERROR_CODES.VALIDATION_ERROR,
          message: duplicateKey ? `${duplicateKey} already exists` : 'Duplicate resource value',
          ...(duplicateKey ? { fields: { [duplicateKey]: 'Already exists' } } : {}),
        },
      })
      return
    }

    logger.error(
      {
        method: req.method,
        path: req.originalUrl,
        errorName: err instanceof Error ? err.name : 'UnknownError',
        ...(isProduction ? {} : { errorMessage: err instanceof Error ? err.message : String(err) }),
      },
      'Unhandled request error',
    )

    res.status(500).json({
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'An internal server error occurred',
      },
    })
  }
}
