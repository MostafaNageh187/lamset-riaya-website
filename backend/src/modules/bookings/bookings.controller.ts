import { getValidated } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendSuccess } from '../../utils/response.js'
import type {
  bookingIdParamSchema,
  createBookingBodySchema,
  listBookingsQuerySchema,
  updateBookingStatusBodySchema,
} from './bookings.schema.js'
import {
  createBooking,
  deleteBooking,
  getBookingById,
  listBookings,
  updateBookingStatus,
} from './bookings.service.js'

export const createBookingHandler = asyncHandler(async (_req, res) => {
  const { body } = getValidated<typeof createBookingBodySchema>(res)
  const created = await createBooking(body)
  sendSuccess(res, 201, created)
})

export const listBookingsHandler = asyncHandler(async (_req, res) => {
  const { query } = getValidated<undefined, undefined, typeof listBookingsQuerySchema>(res)
  const result = await listBookings(query)
  sendSuccess(res, 200, result.items, result.meta)
})

export const getBookingByIdHandler = asyncHandler(async (_req, res) => {
  const { params } = getValidated<undefined, typeof bookingIdParamSchema>(res)
  const booking = await getBookingById(params.id)
  sendSuccess(res, 200, booking)
})

export const updateBookingStatusHandler = asyncHandler(async (_req, res) => {
  const { params, body } = getValidated<
    typeof updateBookingStatusBodySchema,
    typeof bookingIdParamSchema
  >(res)
  const booking = await updateBookingStatus(params.id, body.status)
  sendSuccess(res, 200, booking)
})

export const deleteBookingHandler = asyncHandler(async (_req, res) => {
  const { params } = getValidated<undefined, typeof bookingIdParamSchema>(res)
  const deleted = await deleteBooking(params.id)
  sendSuccess(res, 200, deleted)
})
