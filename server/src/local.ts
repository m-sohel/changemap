import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import mongoose from 'mongoose'
import { startServer } from './server.js'
const dbPath = resolve('.mongodb')
await mkdir(dbPath, { recursive: true })
const database = await MongoMemoryServer.create({
  instance: { dbPath, storageEngine: 'wiredTiger', dbName: 'changemap' },
})
try {
  const server = await startServer(database.getUri('changemap'))
  async function shutdown() {
    server.close()
    await mongoose.disconnect()
    await database.stop()
    process.exit(0)
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
} catch (error) {
  await database.stop()
  throw error
}
