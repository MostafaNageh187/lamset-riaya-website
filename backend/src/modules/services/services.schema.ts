import { z } from 'zod'

const localizedTextSchema = z
  .object({
    ar: z.string().trim().min(1, 'Arabic text is required').max(500),
    en: z.string().trim().min(1, 'English text is required').max(500),
  })
  .strict()

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Slug must be at least 2 characters')
  .max(100, 'Slug must be at most 100 characters')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case')

export const serviceIdParamSchema = z
  .object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid service ID'),
  })
  .strict()

export const listAdminServicesQuerySchema = z
  .object({
    isActive: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
  })
  .strict()

export const createServiceBodySchema = z
  .object({
    slug: slugSchema,
    name: localizedTextSchema,
    description: localizedTextSchema,
    isActive: z.boolean().default(true),
    order: z.number().int().min(0).max(10000).default(0),
  })
  .strict()

export const updateServiceBodySchema = z
  .object({
    slug: slugSchema.optional(),
    name: localizedTextSchema.optional(),
    description: localizedTextSchema.optional(),
    isActive: z.boolean().optional(),
    order: z.number().int().min(0).max(10000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  })

export type CreateServiceBody = z.infer<typeof createServiceBodySchema>
export type UpdateServiceBody = z.infer<typeof updateServiceBodySchema>
export type ListAdminServicesQuery = z.infer<typeof listAdminServicesQuerySchema>
