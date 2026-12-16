import type { RequestHandler, Response } from 'express'
import { ZodError, type ZodTypeAny, type z } from 'zod'
import { ApiError, ERROR_CODES } from '../utils/apiError.js'

export interface ValidationSchemas<
  TBody extends ZodTypeAny | undefined = undefined,
  TParams extends ZodTypeAny | undefined = undefined,
  TQuery extends ZodTypeAny | undefined = undefined,
> {
  body?: TBody
  params?: TParams
  query?: TQuery
}

export interface ValidatedData<TBody = unknown, TParams = unknown, TQuery = unknown> {
  body: TBody
  params: TParams
  query: TQuery
}

function formatZodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys' && issue.keys.length > 0) {
      for (const key of issue.keys) {
        fields[key] = 'Unknown field is not allowed'
      }
      continue
    }
    const key = issue.path.length > 0 ? issue.path.join('.') : '_root'
    if (!fields[key]) {
      fields[key] = issue.message
    }
  }
  return fields
}

export function validate<
  TBody extends ZodTypeAny | undefined = undefined,
  TParams extends ZodTypeAny | undefined = undefined,
  TQuery extends ZodTypeAny | undefined = undefined,
>(schemas: ValidationSchemas<TBody, TParams, TQuery>): RequestHandler {
  return (req, res, next) => {
    try {
      const validated: ValidatedData = {
        body: undefined,
        params: undefined,
        query: undefined,
      }

      if (schemas.params) {
        validated.params = schemas.params.parse(req.params)
      }
      if (schemas.query) {
        validated.query = schemas.query.parse(req.query)
      }
      if (schemas.body) {
        const rawBody = req.body === undefined ? {} : req.body
        validated.body = schemas.body.parse(rawBody)
      }

      res.locals.validated = validated
      next()
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new ApiError(
            400,
            ERROR_CODES.VALIDATION_ERROR,
            'Request validation failed',
            formatZodFields(error),
          ),
        )
        return
      }
      next(error)
    }
  }
}

export function getValidated<
  TBody extends ZodTypeAny | undefined = undefined,
  TParams extends ZodTypeAny | undefined = undefined,
  TQuery extends ZodTypeAny | undefined = undefined,
>(res: Response): {
  body: TBody extends ZodTypeAny ? z.infer<TBody> : undefined
  params: TParams extends ZodTypeAny ? z.infer<TParams> : undefined
  query: TQuery extends ZodTypeAny ? z.infer<TQuery> : undefined
} {
  return res.locals.validated as {
    body: TBody extends ZodTypeAny ? z.infer<TBody> : undefined
    params: TParams extends ZodTypeAny ? z.infer<TParams> : undefined
    query: TQuery extends ZodTypeAny ? z.infer<TQuery> : undefined
  }
}
