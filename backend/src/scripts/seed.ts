import argon2 from 'argon2'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { getEnv } from '../config/env.js'
import { createLogger } from '../config/logger.js'
import { AdminModel } from '../modules/auth/auth.model.js'
import { ServiceModel } from '../modules/services/services.model.js'
import { INITIAL_SERVICES } from '../modules/services/services.seedData.js'

export async function seedServices(): Promise<number> {
  let count = 0
  for (const service of INITIAL_SERVICES) {
    await ServiceModel.updateOne(
      { slug: service.slug },
      {
        $setOnInsert: {
          slug: service.slug,
          name: service.name,
          description: service.description,
          isActive: service.isActive,
          order: service.order,
        },
      },
      { upsert: true },
    )
    count += 1
  }
  return count
}

export async function seedAdmin(email: string, password: string): Promise<'created' | 'exists'> {
  const normalizedEmail = email.trim().toLowerCase()
  const existing = await AdminModel.findOne({ email: normalizedEmail }).lean()
  if (existing) {
    return 'exists'
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
  await AdminModel.create({
    email: normalizedEmail,
    passwordHash,
  })
  return 'created'
}

async function main(): Promise<void> {
  const env = getEnv()
  const logger = createLogger(env)

  if (!env.ADMIN_SEED_EMAIL || !env.ADMIN_SEED_PASSWORD) {
    throw new Error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set to run seed')
  }

  await connectDatabase(env.MONGODB_URI)
  try {
    const servicesCount = await seedServices()
    const adminResult = await seedAdmin(env.ADMIN_SEED_EMAIL, env.ADMIN_SEED_PASSWORD)
    logger.info({ servicesCount, adminResult }, 'Database seed completed')
  } finally {
    await disconnectDatabase()
  }
}

const isEntrypoint =
  process.argv[1] !== undefined && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))

if (isEntrypoint || process.argv[1]?.endsWith('seed.ts')) {
  main().catch((error: unknown) => {
    console.error('Seed failed:', error instanceof Error ? error.message : 'Unknown error')
    process.exitCode = 1
  })
}
