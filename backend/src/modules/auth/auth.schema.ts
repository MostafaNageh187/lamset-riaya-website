import { z } from 'zod'

export const loginBodySchema = z
  .object({
    email: z.string().trim().email('Invalid email address').max(254),
    password: z.string().min(1, 'Password is required').max(200),
  })
  .strict()

export type LoginBody = z.infer<typeof loginBodySchema>
