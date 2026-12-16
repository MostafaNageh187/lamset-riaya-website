import { getValidated } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendSuccess } from '../../utils/response.js'
import type {
  createServiceBodySchema,
  listAdminServicesQuerySchema,
  serviceIdParamSchema,
  updateServiceBodySchema,
} from './services.schema.js'
import {
  createService,
  deleteService,
  listAdminServices,
  listPublicServices,
  updateService,
} from './services.service.js'

export const getPublicServicesHandler = asyncHandler(async (_req, res) => {
  const services = await listPublicServices()
  sendSuccess(res, 200, services)
})

export const listAdminServicesHandler = asyncHandler(async (_req, res) => {
  const { query } = getValidated<undefined, undefined, typeof listAdminServicesQuerySchema>(res)
  const services = await listAdminServices(query)
  sendSuccess(res, 200, services)
})

export const createServiceHandler = asyncHandler(async (_req, res) => {
  const { body } = getValidated<typeof createServiceBodySchema>(res)
  const service = await createService(body)
  sendSuccess(res, 201, service)
})

export const updateServiceHandler = asyncHandler(async (_req, res) => {
  const { params, body } = getValidated<typeof updateServiceBodySchema, typeof serviceIdParamSchema>(
    res,
  )
  const service = await updateService(params.id, body)
  sendSuccess(res, 200, service)
})

export const deleteServiceHandler = asyncHandler(async (_req, res) => {
  const { params } = getValidated<undefined, typeof serviceIdParamSchema>(res)
  const deleted = await deleteService(params.id)
  sendSuccess(res, 200, deleted)
})
