import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import request from 'supertest'
import { afterAll, expect, test } from 'vitest'
import { app } from '../src/app.js'
let database: MongoMemoryServer
test('reports database unavailability', async () => {
  const response = await request(app).get('/api/health')
  expect(response.status).toBe(503)
  expect(response.body.database).toBe('disconnected')
})
test('reports healthy with a real MongoDB connection', async () => {
  database = await MongoMemoryServer.create()
  await mongoose.connect(database.getUri())
  const response = await request(app).get('/api/health')
  expect(response.status).toBe(200)
  expect(response.body).toEqual({
    success: true,
    status: 'healthy',
    database: 'connected',
  })
}, 120000)
afterAll(async () => {
  await mongoose.disconnect()
  await database?.stop()
})
