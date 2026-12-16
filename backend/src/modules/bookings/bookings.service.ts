import type { Types } from 'mongoose'
import { ApiError, ERROR_CODES } from '../../utils/apiError.js'
import type { PaginationMeta } from '../../utils/response.js'
import { ServiceModel } from '../services/services.model.js'
import {
  BookingRequestModel,
  type BookingLocale,
  type BookingServiceType,
  type BookingStatus,
} from './bookings.model.js'
import type { CreateBookingBody, ListBookingsQuery } from './bookings.schema.js'

export interface PublicBookingReceiptDto {
  id: string
  status: BookingStatus
  serviceType: BookingServiceType
  serviceId: string | null
  locale: BookingLocale
  createdAt: string
}

export interface AdminBookingDto {
  id: string
  name: string
  phone: string
  serviceType: BookingServiceType
  serviceId: string | null
  service: {
    id: string
    slug: string
    name: { ar: string; en: string }
  } | null
  area: string | null
  preferredDate: string | null
  notes: string | null
  locale: BookingLocale
  status: BookingStatus
  createdAt: string
  updatedAt: string
}

interface PopulatedService {
  _id: unknown
  slug: string
  name: { ar: string; en: string }
}

interface LeanBooking {
  _id: unknown
  name: string
  phone: string
  serviceType: BookingServiceType
  serviceId: PopulatedService | Types.ObjectId | null
  area?: string
  preferredDate?: Date
  notes?: string
  locale: BookingLocale
  status: BookingStatus
  createdAt: Date
  updatedAt: Date
}

function isPopulatedService(value: LeanBooking['serviceId']): value is PopulatedService {
  return (
    typeof value === 'object' &&
    value !== null &&
    'slug' in value &&
    'name' in value
  )
}

function toAdminBookingDto(doc: LeanBooking): AdminBookingDto {
  const populated = isPopulatedService(doc.serviceId) ? doc.serviceId : null
  const serviceId = populated
    ? String(populated._id)
    : doc.serviceId
      ? String(doc.serviceId)
      : null

  return {
    id: String(doc._id),
    name: doc.name,
    phone: doc.phone,
    serviceType: doc.serviceType,
    serviceId,
    service: populated
      ? {
          id: String(populated._id),
          slug: populated.slug,
          name: { ar: populated.name.ar, en: populated.name.en },
        }
      : null,
    area: doc.area ?? null,
    preferredDate: doc.preferredDate ? doc.preferredDate.toISOString() : null,
    notes: doc.notes ?? null,
    locale: doc.locale,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }
}

export async function createBooking(
  input: CreateBookingBody,
): Promise<PublicBookingReceiptDto> {
  let resolvedServiceId: Types.ObjectId | null = null

  if (input.serviceType !== 'other') {
    const query = input.serviceId
      ? { _id: input.serviceId }
      : { slug: input.serviceSlug }

    const service = await ServiceModel.findOne(query).select('_id isActive').lean()
    if (!service) {
      throw new ApiError(404, ERROR_CODES.SERVICE_NOT_FOUND, 'Requested service was not found')
    }
    if (!service.isActive) {
      throw new ApiError(400, ERROR_CODES.SERVICE_INACTIVE, 'Requested service is currently inactive')
    }
    resolvedServiceId = service._id as Types.ObjectId
  }

  const booking = await BookingRequestModel.create({
    name: input.name,
    phone: input.phone,
    serviceId: resolvedServiceId,
    serviceType: input.serviceType,
    ...(input.area !== undefined ? { area: input.area } : {}),
    ...(input.preferredDate !== undefined ? { preferredDate: input.preferredDate } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    locale: input.locale,
    status: 'new',
  })

  return {
    id: String(booking._id),
    status: booking.status,
    serviceType: booking.serviceType,
    serviceId: booking.serviceId ? String(booking.serviceId) : null,
    locale: booking.locale,
    createdAt: booking.createdAt.toISOString(),
  }
}

export async function listBookings(query: ListBookingsQuery): Promise<{
  items: AdminBookingDto[]
  meta: PaginationMeta
}> {
  const filter: {
    status?: BookingStatus
    createdAt?: { $gte?: Date; $lte?: Date }
  } = {}

  if (query.status !== undefined) {
    filter.status = query.status
  }

  if (query.from !== undefined || query.to !== undefined) {
    filter.createdAt = {}
    if (query.from !== undefined) {
      filter.createdAt.$gte = query.from
    }
    if (query.to !== undefined) {
      filter.createdAt.$lte = query.to
    }
  }

  const skip = (query.page - 1) * query.limit

  const [total, bookings] = await Promise.all([
    BookingRequestModel.countDocuments(filter),
    BookingRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('serviceId', 'slug name')
      .lean<LeanBooking[]>(),
  ])

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit)

  return {
    items: bookings.map(toAdminBookingDto),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  }
}

export async function getBookingById(id: string): Promise<AdminBookingDto> {
  const booking = await BookingRequestModel.findById(id)
    .populate('serviceId', 'slug name')
    .lean<LeanBooking | null>()

  if (!booking) {
    throw new ApiError(404, ERROR_CODES.BOOKING_NOT_FOUND, 'Booking request not found')
  }

  return toAdminBookingDto(booking)
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus,
): Promise<AdminBookingDto> {
  const updated = await BookingRequestModel.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true, runValidators: true },
  )
    .populate('serviceId', 'slug name')
    .lean<LeanBooking | null>()

  if (!updated) {
    throw new ApiError(404, ERROR_CODES.BOOKING_NOT_FOUND, 'Booking request not found')
  }

  return toAdminBookingDto(updated)
}

export async function deleteBooking(id: string): Promise<{ id: string }> {
  const deleted = await BookingRequestModel.findByIdAndDelete(id).select('_id').lean()
  if (!deleted) {
    throw new ApiError(404, ERROR_CODES.BOOKING_NOT_FOUND, 'Booking request not found')
  }
  return { id: String(deleted._id) }
}
