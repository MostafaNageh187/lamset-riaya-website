import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { connectDatabase, disconnectDatabase } from '../src/config/db.js'

let mongoServer: MongoMemoryServer | undefined

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  const uri = mongoServer.getUri()

  process.env.NODE_ENV = 'test'
  process.env.MONGODB_URI = uri
  process.env.CLIENT_ORIGIN = 'http://localhost:5173'
  process.env.JWT_SECRET = 'test-secret-key-with-at-least-32-characters'
  process.env.JWT_EXPIRES_IN = '15m'

  await connectDatabase(uri)
})

afterEach(async () => {
  const collections = mongoose.connection.collections
  for (const collection of Object.values(collections)) {
    await collection.deleteMany({})
  }
})

afterAll(async () => {
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})
