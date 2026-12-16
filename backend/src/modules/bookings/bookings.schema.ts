import { z } from 'zod'
import { parseDateFilterBound, parsePreferredDate } from '../../utils/date.js'
import { normalizeEgyptianPhone } from '../../utils/phone.js'
import { BOOKING_LOCALES, BOOKING_SERVICE_TYPES, BOOKING_STATUSES } from './bookings.model.js'

const objectIdRegex = /^[0-9a-fA-F]{24}$/
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const bookingIdParamSchema = z
  .object({
    id: z.string().regex(objectIdRegex, 'Invalid booking ID'),
  })
  .strict()

export const createBookingBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
    phone: z
      .string()
      .trim()
      .min(1, 'Phone number is required')
      .max(24, 'Phone number is too long')
      .transform((value, ctx) => {
        const normalized = normalizeEgyptianPhone(value)
        if (!normalized) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Invalid Egyptian mobile number',
          })
          return z.NEVER
        }
        return normalized
      }),
    serviceId: z.string().regex(objectIdRegex, 'Invalid service ID').nullable().optional(),
    serviceSlug: z.string().trim().toLowerCase().regex(slugRegex, 'Invalid service slug').optional(),
    serviceType: z.enum(BOOKING_SERVICE_TYPES).default('service'),
    area: z.string().trim().min(1, 'Area cannot be empty').max(120).optional(),
    preferredDate: z
      .string()
      .trim()
      .min(1, 'preferredDate cannot be empty')
      .transform((value, ctx) => {
        const parsed = parsePreferredDate(value)
        if (!parsed.ok) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              parsed.reason === 'past'
                ? 'preferredDate cannot be in the past'
                : 'Invalid preferredDate format',
          })
          return z.NEVER
        }
        return parsed.date
      })
      .optional(),
    notes: z
      .string()
      .trim()
      .max(500, 'Notes must be at most 500 characters')
      .transform((value) => (value.length > 0 ? value : undefined))
      .optional(),
    locale: z.enum(BOOKING_LOCALES).default('ar'),
    website: z.string().max(0, 'Invalid submission').optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.serviceType === 'other') {
      if (data.serviceId || data.serviceSlug) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['serviceId'],
          message: 'serviceId must not be set when serviceType is other',
        })
      }
      return
    }

    if (!data.serviceId && !data.serviceSlug) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serviceId'],
        message: 'serviceId is required',
      })
    }
  })

export const listBookingsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(BOOKING_STATUSES).optional(),
    from: z
      .string()
      .trim()
      .min(1)
      .transform((value, ctx) => {
        const parsed = parseDateFilterBound(value, 'from')
        if (!parsed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Invalid from date',
          })
          return z.NEVER
        }
        return parsed
      })
      .optional(),
    to: z
      .string()
      .trim()
      .min(1)
      .transform((value, ctx) => {
        const parsed = parseDateFilterBound(value, 'to')
        if (!parsed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Invalid to date',
          })
          return z.NEVER
        }
        return parsed
      })
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'from date cannot be after to date',
      })
    }
  })

export const updateBookingStatusBodySchema = z
  .object({
    status: z.enum(BOOKING_STATUSES),
  })
  .strict()

export type CreateBookingBody = z.infer<typeof createBookingBodySchema>
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>
export type UpdateBookingStatusBody = z.infer<typeof updateBookingStatusBodySchema>
