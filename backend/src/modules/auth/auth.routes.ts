import { Router, type RequestHandler } from 'express'
import type { RateLimitRequestHandler } from 'express-rate-limit'
import type { AppEnv } from '../../config/env.js'
import { validate } from '../../middleware/validate.js'
import { createAuthController } from './auth.controller.js'
import { loginBodySchema } from './auth.schema.js'

export interface AuthRouterDeps {
  env: AppEnv
  requireAdmin: RequestHandler
  loginLimiter: RateLimitRequestHandler
}

export function createAuthRouter({ env, requireAdmin, loginLimiter }: AuthRouterDeps): Router {
  const router = Router()
  const controller = createAuthController(env)

  router.post('/login', loginLimiter, validate({ body: loginBodySchema }), controller.login)
  router.post('/logout', controller.logout)
  router.get('/me', requireAdmin, controller.me)

  return router
}
