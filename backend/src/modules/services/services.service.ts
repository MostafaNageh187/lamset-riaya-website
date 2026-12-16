import { ApiError, ERROR_CODES } from '../../utils/apiError.js'
import { ServiceModel } from './services.model.js'
import type {
  CreateServiceBody,
  ListAdminServicesQuery,
  UpdateServiceBody,
} from './services.schema.js'

export interface PublicServiceDto {
  id: string
  slug: string
  name: { ar: string; en: string }
  description: { ar: string; en: string }
  order: number
}

export interface AdminServiceDto extends PublicServiceDto {
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface LeanService {
  _id: unknown
  slug: string
  name: { ar: string; en: string }
  description: { ar: string; en: string }
  isActive: boolean
  order: number
  createdAt: Date
  updatedAt: Date
}

function toPublicDto(service: LeanService): PublicServiceDto {
  return {
    id: String(service._id),
    slug: service.slug,
    name: { ar: service.name.ar, en: service.name.en },
    description: { ar: service.description.ar, en: service.description.en },
    order: service.order,
  }
}

function toAdminDto(service: LeanService): AdminServiceDto {
  return {
    ...toPublicDto(service),
    isActive: service.isActive,
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString(),
  }
}

export async function listPublicServices(): Promise<PublicServiceDto[]> {
  const services = await ServiceModel.find({ isActive: true })
    .sort({ order: 1, createdAt: 1 })
    .lean<LeanService[]>()
  return services.map(toPublicDto)
}

export async function listAdminServices(
  query: ListAdminServicesQuery,
): Promise<AdminServiceDto[]> {
  const filter: { isActive?: boolean } = {}
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive
  }
  const services = await ServiceModel.find(filter)
    .sort({ order: 1, createdAt: 1 })
    .lean<LeanService[]>()
  return services.map(toAdminDto)
}

export async function createService(input: CreateServiceBody): Promise<AdminServiceDto> {
  const existing = await ServiceModel.findOne({ slug: input.slug }).select('_id').lean()
  if (existing) {
    throw new ApiError(409, ERROR_CODES.SLUG_ALREADY_EXISTS, 'Service slug already exists', {
      slug: 'Slug already exists',
    })
  }

  const created = await ServiceModel.create({
    slug: input.slug,
    name: { ar: input.name.ar, en: input.name.en },
    description: { ar: input.description.ar, en: input.description.en },
    isActive: input.isActive,
    order: input.order,
  })

  return toAdminDto(created.toObject() as unknown as LeanService)
}

export async function updateService(
  id: string,
  input: UpdateServiceBody,
): Promise<AdminServiceDto> {
  if (input.slug !== undefined) {
    const conflict = await ServiceModel.findOne({
      slug: input.slug,
      _id: { $ne: id },
    })
      .select('_id')
      .lean()
    if (conflict) {
      throw new ApiError(409, ERROR_CODES.SLUG_ALREADY_EXISTS, 'Service slug already exists', {
        slug: 'Slug already exists',
      })
    }
  }

  const updateFields: Record<string, unknown> = {}
  if (input.slug !== undefined) updateFields.slug = input.slug
  if (input.name !== undefined) updateFields.name = { ar: input.name.ar, en: input.name.en }
  if (input.description !== undefined) {
    updateFields.description = { ar: input.description.ar, en: input.description.en }
  }
  if (input.isActive !== undefined) updateFields.isActive = input.isActive
  if (input.order !== undefined) updateFields.order = input.order

  const updated = await ServiceModel.findByIdAndUpdate(
    id,
    { $set: updateFields },
    { new: true, runValidators: true },
  ).lean<LeanService | null>()

  if (!updated) {
    throw new ApiError(404, ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found')
  }

  return toAdminDto(updated)
}

export async function deleteService(id: string): Promise<{ id: string }> {
  const deleted = await ServiceModel.findByIdAndDelete(id).select('_id').lean()
  if (!deleted) {
    throw new ApiError(404, ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found')
  }
  return { id: String(deleted._id) }
}
