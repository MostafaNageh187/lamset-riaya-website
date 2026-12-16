import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

const adminSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

adminSchema.index({ email: 1 }, { unique: true })

export type AdminAttrs = InferSchemaType<typeof adminSchema>
export type AdminDocument = HydratedDocument<AdminAttrs>

export const AdminModel =
  (mongoose.models.Admin as mongoose.Model<AdminAttrs> | undefined) ??
  mongoose.model<AdminAttrs>('Admin', adminSchema)
