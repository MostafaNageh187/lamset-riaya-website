import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

export const BOOKING_STATUSES = [
  'new',
  'contacted',
  'scheduled',
  'done',
  'cancelled',
] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const BOOKING_LOCALES = ['ar', 'en'] as const
export type BookingLocale = (typeof BOOKING_LOCALES)[number]

export const BOOKING_SERVICE_TYPES = ['service', 'other'] as const
export type BookingServiceType = (typeof BOOKING_SERVICE_TYPES)[number]

const bookingRequestSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    serviceType: {
      type: String,
      enum: BOOKING_SERVICE_TYPES,
      required: true,
      default: 'service',
    },
    area: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    preferredDate: {
      type: Date,
      default: undefined,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: undefined,
    },
    locale: {
      type: String,
      enum: BOOKING_LOCALES,
      required: true,
      default: 'ar',
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
      default: 'new',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

bookingRequestSchema.index({ status: 1, createdAt: -1 })
bookingRequestSchema.index({ createdAt: -1 })

export type BookingRequestAttrs = InferSchemaType<typeof bookingRequestSchema>
export type BookingRequestDocument = HydratedDocument<BookingRequestAttrs>

export const BookingRequestModel =
  (mongoose.models.BookingRequest as mongoose.Model<BookingRequestAttrs> | undefined) ??
  mongoose.model<BookingRequestAttrs>('BookingRequest', bookingRequestSchema)
