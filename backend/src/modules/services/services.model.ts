import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

const localizedTextSchema = new Schema(
  {
    ar: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const serviceSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: localizedTextSchema,
      required: true,
    },
    description: {
      type: localizedTextSchema,
      required: true,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    order: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

serviceSchema.index({ slug: 1 }, { unique: true })
serviceSchema.index({ isActive: 1, order: 1 })

export type ServiceAttrs = InferSchemaType<typeof serviceSchema>
export type ServiceDocument = HydratedDocument<ServiceAttrs>

export const ServiceModel =
  (mongoose.models.Service as mongoose.Model<ServiceAttrs> | undefined) ??
  mongoose.model<ServiceAttrs>('Service', serviceSchema)
