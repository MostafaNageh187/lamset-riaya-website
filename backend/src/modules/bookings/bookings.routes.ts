import { Router, type RequestHandler } from 'express'
import type { RateLimitRequestHandler } from 'express-rate-limit'
import { validate } from '../../middleware/validate.js'
import {
  createBookingHandler,
  deleteBookingHandler,
  getBookingByIdHandler,
  listBookingsHandler,
  updateBookingStatusHandler,
} from './bookings.controller.js'
import {
  bookingIdParamSchema,
  createBookingBodySchema,
  listBookingsQuerySchema,
  updateBookingStatusBodySchema,
} from './bookings.schema.js'

export interface BookingsRouterDeps {
  requireAdmin: RequestHandler
  originCheck: RequestHandler
  bookingLimiter: RateLimitRequestHandler
}

export function createBookingsRouter({
  requireAdmin,
  originCheck,
  bookingLimiter,
}: BookingsRouterDeps): Router {
  const router = Router()

  router.post(
    '/',
    bookingLimiter,
    validate({ body: createBookingBodySchema }),
    createBookingHandler,
  )

  router.get(
    '/',
    requireAdmin,
    validate({ query: listBookingsQuerySchema }),
    listBookingsHandler,
  )

  router.get(
    '/:id',
    requireAdmin,
    validate({ params: bookingIdParamSchema }),
    getBookingByIdHandler,
  )

  router.patch(
    '/:id',
    requireAdmin,
    originCheck,
    validate({ params: bookingIdParamSchema, body: updateBookingStatusBodySchema }),
    updateBookingStatusHandler,
  )

  router.delete(
    '/:id',
    requireAdmin,
    originCheck,
    validate({ params: bookingIdParamSchema }),
    deleteBookingHandler,
  )

  return router
}
