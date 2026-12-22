import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { app } from './app.js'
import { env } from './config/env.js'
export async function startServer(uri = env.MONGODB_URI) {
  await mongoose.connect(uri, {
    dbName: env.MONGODB_DB_NAME,
    serverSelectionTimeoutMS: 15000,
  })
  return app.listen(env.PORT, () =>
    console.log('ChangeMap API listening on port ' + env.PORT),
  )
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  startServer().catch((error: unknown) => {
    console.error('API startup failed:', error)
    process.exitCode = 1
  })
}
