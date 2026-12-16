import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { ServiceModel } from '../src/modules/services/services.model.js'
import { seedServices } from '../src/scripts/seed.js'
import { createAndLoginAdmin, createTestEnv, TEST_ORIGIN } from './helpers.js'

describe('Services public and admin endpoints', () => {
  it('seeds all 5 front-end services including home lab sample collection and returns active only publicly', async () => {
    const app = createApp(createTestEnv())
    await seedServices()

    await ServiceModel.create({
      slug: 'hidden-draft-service',
      name: { ar: 'خدمة غير نشطة', en: 'Inactive Draft' },
      description: { ar: 'وصف', en: 'Description' },
      isActive: false,
      order: 99,
    })

    const res = await request(app).get('/api/v1/services')
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(5)
    expect(res.body.data.map((s: { slug: string }) => s.slug)).toEqual([
      'iv-cannula-fluids',
      'blood-transfusion',
      'catheter-feeding-tube',
      'injections-wound-dressing',
      'home-lab-sample-collection',
    ])
    expect(res.body.data[4].name.ar).toBe('سحب عينات التحليل من المنزل')
  })

  it('protects admin services routes with auth and Origin checks and supports full CRUD', async () => {
    const app = createApp(createTestEnv())

    const unauth = await request(app).get('/api/v1/admin/services')
    expect(unauth.status).toBe(401)
    expect(unauth.body.error.code).toBe('UNAUTHORIZED')

    const cookies = await createAndLoginAdmin(app)

    // Missing Origin on state-changing admin request -> 403 FORBIDDEN_ORIGIN
    const missingOrigin = await request(app)
      .post('/api/v1/admin/services')
      .set('Cookie', cookies)
      .send({
        slug: 'post-op-care',
        name: { ar: 'رعاية ما بعد الجراحة', en: 'Post-Op Care' },
        description: { ar: 'متابعة تمريضية', en: 'Nursing follow-up' },
        isActive: true,
        order: 6,
      })
    expect(missingOrigin.status).toBe(403)
    expect(missingOrigin.body.error.code).toBe('FORBIDDEN_ORIGIN')

    // Wrong Origin -> 403
    const badOrigin = await request(app)
      .post('/api/v1/admin/services')
      .set('Cookie', cookies)
      .set('Origin', 'https://attacker.example')
      .send({
        slug: 'post-op-care',
        name: { ar: 'رعاية ما بعد الجراحة', en: 'Post-Op Care' },
        description: { ar: 'متابعة تمريضية', en: 'Nursing follow-up' },
      })
    expect(badOrigin.status).toBe(403)
    expect(badOrigin.body.error.code).toBe('FORBIDDEN_ORIGIN')

    // Create valid service
    const created = await request(app)
      .post('/api/v1/admin/services')
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
      .send({
        slug: 'post-op-care',
        name: { ar: 'رعاية ما بعد الجراحة', en: 'Post-Op Care' },
        description: { ar: 'متابعة تمريضية', en: 'Nursing follow-up' },
        isActive: false,
        order: 6,
      })
    expect(created.status).toBe(201)
    const serviceId = created.body.data.id as string

    // Duplicate slug -> 409
    const duplicate = await request(app)
      .post('/api/v1/admin/services')
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
      .send({
        slug: 'post-op-care',
        name: { ar: 'مكرر', en: 'Duplicate' },
        description: { ar: 'وصف', en: 'Desc' },
      })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error.code).toBe('SLUG_ALREADY_EXISTS')

    // Admin list includes inactive
    const adminList = await request(app)
      .get('/api/v1/admin/services')
      .set('Cookie', cookies)
    expect(adminList.status).toBe(200)
    expect(adminList.body.data).toHaveLength(1)
    expect(adminList.body.data[0].isActive).toBe(false)

    // Patch service to active
    const patched = await request(app)
      .patch(`/api/v1/admin/services/${serviceId}`)
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
      .send({ isActive: true })
    expect(patched.status).toBe(200)
    expect(patched.body.data.isActive).toBe(true)

    // Delete service
    const deleted = await request(app)
      .delete(`/api/v1/admin/services/${serviceId}`)
      .set('Cookie', cookies)
      .set('Origin', TEST_ORIGIN)
    expect(deleted.status).toBe(200)
    expect(deleted.body.data.id).toBe(serviceId)
  })
})
