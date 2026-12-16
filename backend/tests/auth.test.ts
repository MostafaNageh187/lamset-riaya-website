import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { seedAdmin } from '../src/scripts/seed.js'
import { createTestEnv, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from './helpers.js'

describe('Auth flow and rate limiting', () => {
  it('logs in seeded admin, sets httpOnly cookie, serves /me, and logs out', async () => {
    const app = createApp(createTestEnv({ COOKIE_SECURE: 'true', COOKIE_SAME_SITE: 'strict' }))
    await seedAdmin(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD)

    const unauthMe = await request(app).get('/api/v1/auth/me')
    expect(unauthMe.status).toBe(401)
    expect(unauthMe.body.error.code).toBe('UNAUTHORIZED')

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD })

    expect(loginRes.status).toBe(200)
    expect(loginRes.body.data.admin.email).toBe(TEST_ADMIN_EMAIL)
    expect(loginRes.body.data.admin.passwordHash).toBeUndefined()

    const cookies = loginRes.headers['set-cookie'] as string[]
    expect(cookies).toBeDefined()
    expect(cookies[0]).toContain('lr_admin_token=')
    expect(cookies[0]).toContain('HttpOnly')
    expect(cookies[0]).toContain('Secure')
    expect(cookies[0]).toContain('SameSite=Strict')

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', cookies)
    expect(meRes.status).toBe(200)
    expect(meRes.body.data.admin.email).toBe(TEST_ADMIN_EMAIL)

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookies)
    expect(logoutRes.status).toBe(200)
    expect(logoutRes.body.data.loggedOut).toBe(true)

    const clearedCookies = logoutRes.headers['set-cookie'] as string[]
    expect(clearedCookies[0]).toContain('lr_admin_token=;')
  })

  it('rejects invalid credentials and unknown login fields', async () => {
    const app = createApp(createTestEnv())
    await seedAdmin(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD)

    const badPass = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'WrongPassword123' })
    expect(badPass.status).toBe(401)
    expect(badPass.body.error.code).toBe('INVALID_CREDENTIALS')

    const extraField = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD, role: 'superadmin' })
    expect(extraField.status).toBe(400)
    expect(extraField.body.error.code).toBe('VALIDATION_ERROR')
    expect(extraField.body.error.fields.role).toBeDefined()
  })

  it('rate limits /api/v1/auth/login after configured max attempts', async () => {
    const app = createApp(createTestEnv({ LOGIN_RATE_LIMIT_MAX: '2' }))
    await seedAdmin(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD)

    const first = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'wrong' })
    expect(first.status).toBe(401)

    const second = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'wrong' })
    expect(second.status).toBe(401)

    const third = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD })
    expect(third.status).toBe(429)
    expect(third.body.error.code).toBe('RATE_LIMIT_EXCEEDED')
  })
})
