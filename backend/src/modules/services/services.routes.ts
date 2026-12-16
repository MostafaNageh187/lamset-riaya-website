import { Router, type RequestHandler } from 'express'
import { validate } from '../../middleware/validate.js'
import {
  createServiceHandler,
  deleteServiceHandler,
  getPublicServicesHandler,
  listAdminServicesHandler,
  updateServiceHandler,
} from './services.controller.js'
import {
  createServiceBodySchema,
  listAdminServicesQuerySchema,
  serviceIdParamSchema,
  updateServiceBodySchema,
} from './services.schema.js'

export function createPublicServicesRouter(): Router {
  const router = Router()
  router.get('/', getPublicServicesHandler)
  return router
}

export function createAdminServicesRouter(
  requireAdmin: RequestHandler,
  originCheck: RequestHandler,
): Router {
  const router = Router()

  router.use(requireAdmin)

  router.get(
    '/',
    validate({ query: listAdminServicesQuerySchema }),
    listAdminServicesHandler,
  )
  router.post(
    '/',
    originCheck,
    validate({ body: createServiceBodySchema }),
    createServiceHandler,
  )
  router.patch(
    '/:id',
    originCheck,
    validate({ params: serviceIdParamSchema, body: updateServiceBodySchema }),
    updateServiceHandler,
  )
  router.delete(
    '/:id',
    originCheck,
    validate({ params: serviceIdParamSchema }),
    deleteServiceHandler,
  )

  return router
}
