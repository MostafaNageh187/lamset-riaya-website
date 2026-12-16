import argon2 from 'argon2'
import jwt, { type SignOptions } from 'jsonwebtoken'
import type { AppEnv } from '../../config/env.js'
import { ApiError, ERROR_CODES } from '../../utils/apiError.js'
import { AdminModel } from './auth.model.js'

export interface LoginResult {
  token: string
  admin: {
    id: string
    email: string
  }
}

export function parseDurationToMs(duration: string): number | undefined {
  const match = /^(\d+)(ms|s|m|h|d)$/i.exec(duration.trim())
  if (!match) {
    return undefined
  }
  const value = Number(match[1])
  const unit = match[2]?.toLowerCase()
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  }
  const multiplier = unit ? multipliers[unit] : undefined
  return multiplier ? value * multiplier : undefined
}

export async function authenticateAdmin(
  email: string,
  password: string,
  env: Pick<AppEnv, 'JWT_SECRET' | 'JWT_EXPIRES_IN'>,
): Promise<LoginResult> {
  const normalizedEmail = email.trim().toLowerCase()
  const admin = await AdminModel.findOne({ email: normalizedEmail })
    .select('_id email passwordHash')
    .lean()

  if (!admin) {
    throw new ApiError(401, ERROR_CODES.INVALID_CREDENTIALS, 'Invalid email or password')
  }

  const validPassword = await argon2.verify(admin.passwordHash, password)
  if (!validPassword) {
    throw new ApiError(401, ERROR_CODES.INVALID_CREDENTIALS, 'Invalid email or password')
  }

  const signOptions: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  }

  const token = jwt.sign(
    {
      sub: String(admin._id),
      email: admin.email,
    },
    env.JWT_SECRET,
    signOptions,
  )

  return {
    token,
    admin: {
      id: String(admin._id),
      email: admin.email,
    },
  }
}
