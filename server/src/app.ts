import express from 'express'
import mongoose from 'mongoose'
import { ApiError, errorHandler } from './middleware/errors.js'
import { apiRouter } from './routes/api.js'
export const app = express()
app.use(express.json())
app.get('/api/health', async (_req, res) => {
  try {
    if (!mongoose.connection.db) throw new Error('Database unavailable')
    await mongoose.connection.db.admin().ping()
    res.json({ success: true, status: 'healthy', database: 'connected' })
  } catch {
    res
      .status(503)
      .json({ success: false, status: 'unavailable', database: 'disconnected' })
  }
})

app.use('/api', apiRouter)
app.use((_request, _response, next) =>
  next(new ApiError(404, 'NOT_FOUND', 'Endpoint not found.')),
)
app.use(errorHandler)
