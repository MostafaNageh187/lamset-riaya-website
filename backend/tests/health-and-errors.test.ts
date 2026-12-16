import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createTestEnv, TEST_ORIGIN } from './helpers.js'

describe('Health, security headers, CORS, and error handling', () => {
  it('returns health status and connected database', async () => {
    const app = createApp(createTestEnv())
    const res = await request(app).get('/api/v1/health')

    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('ok')
    expect(res.body.data.database).toBe('connected')
    expect(res.headers['x-powered-by']).toBeUndefined()
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })

  it('returns JSON 404 for unknown routes', async () => {
    const app = createApp(createTestEnv())
    const res = await request(app).get('/api/v1/does-not-exist')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found',
      },
    })
  })

  it('rejects malformed JSON with INVALID_JSON', async () => {
    const app = createApp(createTestEnv())
    const res = await request(app)
      .post('/api/v1/bookings')
      .set('Content-Type', 'application/json')
      .send('{"broken": ')

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('INVALID_JSON')
  })

  it('enforces 10kb JSON body limit', async () => {
    const app = createApp(createTestEnv())
    const huge = 'a'.repeat(12 * 1024)
    const res = await request(app)
      .post('/api/v1/bookings')
      .send({ name: 'Test', phone: '01012345678', notes: huge })

    expect(res.status).toBe(413)
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE')
  })

  it('allows CORS for CLIENT_ORIGIN and omits CORS headers for disallowed origins', async () => {
    const app = createApp(createTestEnv())

    const allowed = await request(app)
      .get('/api/v1/services')
      .set('Origin', TEST_ORIGIN)
    expect(allowed.status).toBe(200)
    expect(allowed.headers['access-control-allow-origin']).toBe(TEST_ORIGIN)
    expect(allowed.headers['access-control-allow-credentials']).toBe('true')

    const disallowed = await request(app)
      .get('/api/v1/services')
      .set('Origin', 'https://evil.example')
    expect(disallowed.status).toBe(200)
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined()
  })
})
