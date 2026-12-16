import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { BookingRequestModel } from '../src/modules/bookings/bookings.model.js'
import { ServiceModel } from '../src/modules/services/services.model.js'
import { seedServices } from '../src/scripts/seed.js'
import { getCairoTodayYmd } from '../src/utils/date.js'
import { createAndLoginAdmin, createTestEnv, TEST_ORIGIN } from './helpers.js'

describe('Bookings public and admin flows', () => {
  it('creates bookings with Egyptian phone normalization (including Arabic digits) and supports "other" enquiries', async () => {
    const app = createApp(createTestEnv())
    await seedServices()
    const service = await ServiceModel.findOne({ slug: 'home-lab-sample-collection' }).lean()
    expect(service).toBeTruthy()

    const todayCairo = getCairoTodayYmd()

    // Arabic digits + serviceId + preferredDate (today in Cairo)
    const arBooking = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'أحمد محمد',
        phone: '٠١٠١٢٣٤٥٦٧٨',
        serviceId: String(service!._id),
        area: 'الدقي، الجيزة',
        preferredDate: todayCairo,
        notes: 'الدور الثالث',
        locale: 'ar',
        website: '',
      })

    expect(arBooking.status).toBe(201)
    expect(arBooking.body.data.status).toBe('new')
    expect(arBooking.body.data.locale).toBe('ar')
    expect(arBooking.body.data.serviceType).toBe('service')

    const stored = await BookingRequestModel.findById(arBooking.body.data.id).lean()
    expect(stored?.phone).toBe('+201012345678')
    expect(stored?.preferredDate).toBeInstanceOf(Date)

    // Form-only submission for "other" enquiry (no area, no preferredDate, no serviceId)
    const otherBooking = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'Mona Ali',
        phone: '+20 12 3456 7890',
        serviceType: 'other',
        locale: 'en',
      })

    expect(otherBooking.status).toBe(201)
    expect(otherBooking.body.data.serviceType).toBe('other')
    expect(otherBooking.body.data.serviceId).toBeNull()
  })

  it('rejects invalid phones, past dates in Africa/Cairo, honeypot spam, unknown fields, and inactive services', async () => {
    const app = createApp(createTestEnv())
    const inactive = await ServiceModel.create({
      slug: 'inactive-svc',
      name: { ar: 'معطلة', en: 'Inactive' },
      description: { ar: 'وصف', en: 'Desc' },
      isActive: false,
      order: 1,
    })

    // Invalid phone
    const badPhone = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'Test User',
        phone: '01312345678',
        serviceType: 'other',
      })
    expect(badPhone.status).toBe(400)
    expect(badPhone.body.error.code).toBe('VALIDATION_ERROR')
    expect(badPhone.body.error.fields.phone).toBeDefined()

    // Past date
    const pastDate = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'Test User',
        phone: '01112227322',
        serviceType: 'other',
        preferredDate: '2020-01-01',
      })
    expect(pastDate.status).toBe(400)
    expect(pastDate.body.error.fields.preferredDate).toBeDefined()

    // Filled honeypot
    const bot = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'Bot',
        phone: '01112227322',
        serviceType: 'other',
        website: 'https://spam.example',
      })
    expect(bot.status).toBe(400)
    expect(bot.body.error.code).toBe('VALIDATION_ERROR')

    // Unknown field
    const unknownField = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'User',
        phone: '01112227322',
        serviceType: 'other',
        status: 'done',
      })
    expect(unknownField.status).toBe(400)
    expect(unknownField.body.error.fields.status).toBeDefined()

    // Inactive service
    const inactiveRes = await request(app)
      .post('/api/v1/bookings')
      .send({
        name: 'User',
        phone: '01512345678',
        serviceId: String(inactive._id),
      })
    expect(inactiveRes.status).toBe(400)
    expect(inactiveRes.body.error.code).toBe('SERVICE_INACTIVE')
  })

  it('supports admin list filtering/pagination, status-only patch, delete, and blocks NoSQL injection', async () => {
    const app = createApp(createTestEnv())
    await seedServices()
    const service = await ServiceModel.findOne({ slug: 'iv-cannula-fluids' }).lean()

    const b1 = await request(app).post('/api/v1/bookings').send({
      name: 'First Patient',
      phone: '01000000001',
      serviceId: String(service!._id),
      locale: 'en',
    })
    const b2 = await request(app).post('/api/v1/bookings').send({
      name: 'Second Patient',
      phone: '01100000002',
      serviceType: 'other',
      locale: 'ar',
    })
    expect(b1.status).toBe(201)
    expect(b2.status).toBe(201)

    // Unauthenticated access denied
    const unauth = await request(app).get('/api/v1/bookings')
    expect(unauth.status).toBe(401)

    const cookies = await createAndLoginAdmin(app)

    // NoSQL injection query attempt blocked by Zod
    const nosqlAttempt = await request(app)
      .get('/api/v1/bookings?status[$ne]=done')
      .set('Cookie', cookies)
    expect(nosqlAttempt.status).toBe(400)
    expect(nosqlAttempt.body.error.code).toBe('VALIDATION_ERROR')

    // Pagination check
    const page1 = await request(app)
      .get('/api/v1/bookings?page=1&limit=1')
      .set('Cookie', cookies)
    expect(page1.status).toBe(200)
    expect(page1.body.data).toHaveLength(1)
    expect(page1.body.meta).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    })

    const id1 = b1.body.data.id as string

    // Get by ID
    const detail = await request(app)
      .get(`/api/v1/bookings/${id1}`)
      .set('Cookie', cookies)
    expect(detail.status).toBe(200)
    expect(detail.body.data.phone).toBe('+201000000001')
    expect(detail.body.data.service.slug).toBe('iv-cannula-fluids')

    // PATCH rejects non-status fields and missing Origin
    const missingOrigin = await request(app)
      .patch(`/api/v1/bookings/${id1}`)
      .set('Cookie', cookies)
      .send({ status: 'contacted' })
    expect(missingOrigin.status).toBe(403)

    const nonStatusPatch = await request(app)
      .patch(`/api/v1/bookings/${id1}`)
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
      .send({ status: 'contacted', name: 'Tampered' })
    expect(nonStatusPatch.status).toBe(400)
    expect(nonStatusPatch.body.error.fields.name).toBeDefined()

    // Valid status update
    const updated = await request(app)
      .patch(`/api/v1/bookings/${id1}`)
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
      .send({ status: 'scheduled' })
    expect(updated.status).toBe(200)
    expect(updated.body.data.status).toBe('scheduled')

    // Filter by status & today's date
    const todayCairo = getCairoTodayYmd()
    const filtered = await request(app)
      .get(`/api/v1/bookings?status=scheduled&from=${todayCairo}&to=${todayCairo}`)
      .set('Cookie', cookies)
    expect(filtered.status).toBe(200)
    expect(filtered.body.data).toHaveLength(1)
    expect(filtered.body.data[0].id).toBe(id1)

    // Delete booking
    const deleted = await request(app)
      .delete(`/api/v1/bookings/${id1}`)
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
    expect(deleted.status).toBe(200)

    const afterDelete = await request(app)
      .get(`/api/v1/bookings/${id1}`)
      .set('Cookie', cookies)
    expect(afterDelete.status).toBe(404)
    expect(afterDelete.body.error.code).toBe('BOOKING_NOT_FOUND')
  })

  it('rate limits POST /api/v1/bookings', async () => {
    const app = createApp(createTestEnv({ BOOKING_RATE_LIMIT_MAX: '2' }))

    const payload = {
      name: 'Rate Limit User',
      phone: '01012345678',
      serviceType: 'other',
    }

    expect((await request(app).post('/api/v1/bookings').send(payload)).status).toBe(201)
    expect((await request(app).post('/api/v1/bookings').send(payload)).status).toBe(201)

    const third = await request(app).post('/api/v1/bookings').send(payload)
    expect(third.status).toBe(429)
    expect(third.body.error.code).toBe('RATE_LIMIT_EXCEEDED')
  })
})
