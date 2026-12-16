import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import type { AppEnv } from '../config/env.js'
import { AdminModel } from '../modules/auth/auth.model.js'
import { ApiError, ERROR_CODES } from '../utils/apiError.js'

export interface AuthenticatedAdmin {
  id: string
  email: string
}

interface AdminJwtPayload {
  sub?: unknown
  email?: unknown
}

export function createRequireAdmin(env: Pick<AppEnv, 'JWT_SECRET' | 'COOKIE_NAME'>): RequestHandler {
  return async (req, res, next) => {
    try {
      const cookies = req.cookies as Record<string, unknown> | undefined
      const token = cookies?.[env.COOKIE_NAME]

      if (typeof token !== 'string' || token.length === 0) {
        next(new ApiError(401, ERROR_CODES.UNAUTHORIZED, 'Authentication required'))
        return
      }

      let decoded: AdminJwtPayload
      try {
        const verified = jwt.verify(token, env.JWT_SECRET, {
          algorithms: ['HS256'],
        })
        if (typeof verified !== 'object' || verified === null) {
          next(new ApiError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid authentication token'))
          return
        }
        decoded = verified as AdminJwtPayload
      } catch {
        next(new ApiError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid or expired authentication token'))
        return
      }

      if (typeof decoded.sub !== 'string' || !mongoose.isValidObjectId(decoded.sub)) {
        next(new ApiError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid authentication token'))
        return
      }

      const admin = await AdminModel.findById(decoded.sub).select('_id email').lean()
      if (!admin) {
        next(new ApiError(401, ERROR_CODES.UNAUTHORIZED, 'Authentication required'))
        return
      }

      res.locals.admin = {
        id: String(admin._id),
        email: admin.email,
      } satisfies AuthenticatedAdmin

      next()
    } catch (error) {
      next(error)
    }
  }
}
