import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { getEnv } from './config/env.js'
import { createLogger } from './config/logger.js'

async function startServer(): Promise<void> {
  const env = getEnv()
  const logger = createLogger(env)

  await connectDatabase(env.MONGODB_URI)
  logger.info('Connected to MongoDB')

  const app = createApp(env, { logger })
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'Lamset Riaya API listening')
  })

  let shuttingDown = false

  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) {
      return
    }
    shuttingDown = true
    logger.info({ signal }, 'Shutting down gracefully')

    const forceTimer = setTimeout(() => {
      logger.error('Graceful shutdown timed out; forcing exit')
      process.exit(1)
    }, 10_000)
    forceTimer.unref()

    server.close(async (closeError) => {
      if (closeError) {
        logger.error({ err: closeError }, 'Error closing HTTP server')
      }
      try {
        await disconnectDatabase()
        logger.info('Disconnected from MongoDB')
        clearTimeout(forceTimer)
        process.exit(closeError ? 1 : 0)
      } catch (dbError) {
        logger.error({ err: dbError }, 'Error disconnecting from MongoDB')
        clearTimeout(forceTimer)
        process.exit(1)
      }
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer().catch((error: unknown) => {
  console.error(
    'Failed to start server:',
    error instanceof Error ? error.message : 'Unknown error',
  )
  process.exit(1)
})
