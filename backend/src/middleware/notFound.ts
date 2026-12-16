import type { RequestHandler } from 'express'
import { ERROR_CODES } from '../utils/apiError.js'

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: 'Endpoint not found',
    },
  })
}
