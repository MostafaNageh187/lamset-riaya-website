import type { Response } from 'express'

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  data: T,
  meta?: PaginationMeta | Record<string, unknown>,
): void {
  if (meta !== undefined) {
    res.status(statusCode).json({ data, meta })
    return
  }
  res.status(statusCode).json({ data })
}
