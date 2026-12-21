import express from 'express'
import mongoose from 'mongoose'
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
