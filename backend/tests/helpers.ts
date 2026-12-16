import type { Express } from 'express'
import request from 'supertest'
import { parseEnv, type AppEnv } from '../src/config/env.js'
import { seedAdmin } from '../src/scripts/seed.js'

export const TEST_ORIGIN = 'http://localhost:5173'
export const TEST_ADMIN_EMAIL = 'admin@lamsetriaya.example'
export const TEST_ADMIN_PASSWORD = 'TestPassword123!Strong'

export function createTestEnv(overrides: Partial<Record<string, string>> = {}): AppEnv {
  return parseEnv({
    ...process.env,
    NODE_ENV: 'test',
    PORT: '4000',
    MONGODB_URI: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/lamset_riaya_test',
    CLIENT_ORIGIN: TEST_ORIGIN,
    JWT_SECRET: 'test-secret-key-with-at-least-32-characters',
    JWT_EXPIRES_IN: '15m',
    COOKIE_NAME: 'lr_admin_token',
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
    LOG_LEVEL: 'silent',
    RATE_LIMIT_WINDOW_MS: '60000',
    BOOKING_RATE_LIMIT_MAX: '50',
    LOGIN_RATE_LIMIT_MAX: '50',
    ...overrides,
  })
}

export async function createAndLoginAdmin(
  app: Express,
  email: string = TEST_ADMIN_EMAIL,
  password: string = TEST_ADMIN_PASSWORD,
): Promise<string[]> {
  await seedAdmin(email, password)
  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password })

  if (loginRes.status !== 200) {
    throw new Error(`Expected login 200, got ${loginRes.status}`)
  }

  const cookies = loginRes.headers['set-cookie']
  if (!cookies || !Array.isArray(cookies)) {
    throw new Error('Expected Set-Cookie header on login')
  }
  return cookies
}
