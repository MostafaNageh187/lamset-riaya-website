import type { CookieOptions, RequestHandler } from 'express'
import type { AppEnv } from '../../config/env.js'
import type { AuthenticatedAdmin } from '../../middleware/auth.js'
import { getValidated } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendSuccess } from '../../utils/response.js'
import type { loginBodySchema } from './auth.schema.js'
import { authenticateAdmin, parseDurationToMs } from './auth.service.js'

function buildCookieOptions(env: AppEnv, maxAgeMs?: number): CookieOptions {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
  }
}

export function createAuthController(env: AppEnv): {
  login: RequestHandler
  logout: RequestHandler
  me: RequestHandler
} {
  const maxAgeMs = parseDurationToMs(env.JWT_EXPIRES_IN)

  const login = asyncHandler(async (_req, res) => {
    const { body } = getValidated<typeof loginBodySchema>(res)
    const result = await authenticateAdmin(body.email, body.password, env)

    res.cookie(env.COOKIE_NAME, result.token, buildCookieOptions(env, maxAgeMs))
    sendSuccess(res, 200, { admin: result.admin })
  })

  const logout: RequestHandler = (_req, res) => {
    res.clearCookie(env.COOKIE_NAME, buildCookieOptions(env))
    sendSuccess(res, 200, { loggedOut: true })
  }

  const me: RequestHandler = (_req, res) => {
    const admin = res.locals.admin as AuthenticatedAdmin
    sendSuccess(res, 200, { admin })
  }

  return { login, logout, me }
}
