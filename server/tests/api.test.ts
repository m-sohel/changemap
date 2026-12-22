import mongoose, { Types } from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { ArchitectureMap } from '../src/models/ArchitectureMap.js'
import { Analysis } from '../src/models/Analysis.js'

let database: MongoMemoryServer
const api = request(app)

beforeAll(async () => {
  database = await MongoMemoryServer.create()
  await mongoose.connect(database.getUri())
}, 120000)

beforeEach(async () => {
  await Promise.all([ArchitectureMap.deleteMany({}), Analysis.deleteMany({})])
})

afterAll(async () => {
  await mongoose.disconnect()
  await database?.stop()
})

async function createMap(name = 'E-commerce') {
  const response = await api
    .post('/api/maps')
    .send({ name, description: 'Test architecture' })
    .expect(201)
  return response.body.data
}

async function addService(
  mapId: string,
  revision: number,
  identifier: string,
  criticality = 'medium',
) {
  const response = await api
    .post(`/api/maps/${mapId}/services`)
    .send({
      revision,
      name: identifier,
      identifier,
      type: 'backend',
      criticality,
      description: `${identifier} description`,
    })
    .expect(201)
  return response.body.data
}

async function addDependency(
  mapId: string,
  revision: number,
  sourceServiceId: string,
  targetServiceId: string,
) {
  const response = await api
    .post(`/api/maps/${mapId}/dependencies`)
    .send({ revision, sourceServiceId, targetServiceId })
    .expect(201)
  return response.body.data
}

describe('architecture map API', () => {
  it('creates independent demo maps with the expected graph and impact', async () => {
    const first = (await api.post('/api/maps/demo').expect(201)).body.data
    const second = (await api.post('/api/maps/demo').expect(201)).body.data
    expect(first).toMatchObject({ name: 'E-commerce Platform', revision: 0 })
    expect(first.services).toHaveLength(8)
    expect(first.dependencies).toHaveLength(7)
    expect(second.id).not.toBe(first.id)
    const firstIds = new Set(
      first.services.map((service: { id: string }) => service.id),
    )
    expect(
      second.services.every(
        (service: { id: string }) => !firstIds.has(service.id),
      ),
    ).toBe(true)
    const auth = first.services.find(
      (service: { identifier: string }) =>
        service.identifier === 'authentication',
    )
    const response = await api
      .post(`/api/maps/${first.id}/analyses`)
      .send({
        revision: 0,
        targetServiceId: auth.id,
        changeType: 'breaking-change',
      })
      .expect(201)
    expect(response.body.data.riskLevel).toBe('critical')
    expect(response.body.data.directlyAffected).toHaveLength(1)
    expect(response.body.data.indirectlyAffected).toHaveLength(4)
    expect(response.body.data.unaffected).toHaveLength(2)
    expect(response.body.data.verificationChecklist).toHaveLength(6)
  })
  it('creates, lists, retrieves and edits maps', async () => {
    const map = await createMap()
    expect(map).toMatchObject({
      name: 'E-commerce',
      revision: 0,
      services: [],
      dependencies: [],
    })
    const list = await api.get('/api/maps').expect(200)
    expect(list.body.data).toEqual([
      expect.objectContaining({
        id: map.id,
        serviceCount: 0,
        dependencyCount: 0,
      }),
    ])
    const update = await api
      .patch(`/api/maps/${map.id}`)
      .send({ revision: 0, name: 'Renamed' })
      .expect(200)
    expect(update.body.data).toMatchObject({
      name: 'Renamed',
      description: 'Test architecture',
      revision: 1,
    })
    const read = await api.get(`/api/maps/${map.id}`).expect(200)
    expect(read.body.data).toEqual(update.body.data)
  })

  it('validates resource IDs, missing resources and nonempty input', async () => {
    await api.post('/api/maps').send({ name: '  ' }).expect(400)
    await api
      .post('/api/maps')
      .send({ name: 'Valid', extra: 'unknown' })
      .expect(400)
    await api.get('/api/maps/bad-id').expect(400)
    const missing = await api
      .get(`/api/maps/${new Types.ObjectId()}`)
      .expect(404)
    expect(missing.body.error.code).toBe('MAP_NOT_FOUND')
    await api.get('/unknown').expect(404)
    await api
      .post('/api/maps')
      .set('Content-Type', 'application/json')
      .send('{invalid')
      .expect(400)
  })

  it('updates service fields without resetting omitted fields and validates identifiers', async () => {
    const map = await createMap()
    const withService = await addService(map.id, 0, 'auth')
    const serviceId = withService.services[0].id
    const updated = await api
      .patch(`/api/maps/${map.id}/services/${serviceId}`)
      .send({ revision: 1, name: 'Authentication', position: { x: 30, y: 40 } })
      .expect(200)
    expect(updated.body.data.services[0]).toMatchObject({
      name: 'Authentication',
      description: 'auth description',
      position: { x: 30, y: 40 },
    })
    const duplicate = await api
      .post(`/api/maps/${map.id}/services`)
      .send({
        revision: 2,
        name: 'Auth duplicate',
        identifier: 'AUTH',
        type: 'backend',
        criticality: 'medium',
      })
      .expect(409)
    expect(duplicate.body.error.code).toBe('DUPLICATE_SERVICE_IDENTIFIER')
    await api
      .patch(`/api/maps/${map.id}/services/${serviceId}`)
      .send({ revision: 2 })
      .expect(400)
    const persisted = await api.get(`/api/maps/${map.id}`).expect(200)
    expect(persisted.body.data.revision).toBe(2)
  })

  it('rejects self, duplicate and cross-map dependencies while allowing cycles', async () => {
    const map = await createMap()
    const first = await addService(map.id, 0, 'a')
    const second = await addService(map.id, 1, 'b')
    const a = first.services[0].id
    const b = second.services[1].id
    const otherMap = await createMap('Other')
    const other = await addService(otherMap.id, 0, 'other')
    const foreign = other.services[0].id
    const path = `/api/maps/${map.id}/dependencies`
    await api
      .post(path)
      .send({ revision: 2, sourceServiceId: a, targetServiceId: foreign })
      .expect(404)
    await api
      .post(path)
      .send({ revision: 2, sourceServiceId: a, targetServiceId: a })
      .expect(400)
    await addDependency(map.id, 2, a, b)
    const duplicate = await api
      .post(path)
      .send({ revision: 3, sourceServiceId: a, targetServiceId: b })
      .expect(409)
    expect(duplicate.body.error.code).toBe('DUPLICATE_DEPENDENCY')
    const cycle = await addDependency(map.id, 3, b, a)
    expect(cycle.dependencies).toHaveLength(2)
  })

  it('deletes dependencies and removes both incoming and outgoing edges on service deletion', async () => {
    const map = await createMap()
    await addService(map.id, 0, 'a')
    await addService(map.id, 1, 'b')
    const withServices = await addService(map.id, 2, 'c')
    const [a, b, c] = withServices.services.map(
      (service: { id: string }) => service.id,
    )
    const firstEdge = await addDependency(map.id, 3, a, b)
    await addDependency(map.id, 4, b, c)
    await addDependency(map.id, 5, c, a)
    const removed = await api
      .delete(
        `/api/maps/${map.id}/dependencies/${firstEdge.dependencies[0].id}`,
      )
      .send({ revision: 6 })
      .expect(200)
    expect(removed.body.data.dependencies).toHaveLength(2)
    const updated = await api
      .delete(`/api/maps/${map.id}/services/${c}`)
      .send({ revision: 7 })
      .expect(200)
    expect(
      updated.body.data.services.map((service: { id: string }) => service.id),
    ).toEqual([a, b])
    expect(updated.body.data.dependencies).toEqual([])
    expect(updated.body.data.revision).toBe(8)
  })

  it('allows only one concurrent writer for a revision', async () => {
    const map = await createMap()
    const path = `/api/maps/${map.id}`
    const responses = await Promise.all([
      api.patch(path).send({ revision: 0, name: 'One' }),
      api.patch(path).send({ revision: 0, name: 'Two' }),
    ])
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409])
    expect(
      responses.find(({ status }) => status === 409)?.body.error.code,
    ).toBe('REVISION_CONFLICT')
    const read = await api.get(path).expect(200)
    expect(read.body.data.revision).toBe(1)
  })
})

describe('analysis API', () => {
  it('runs the engine, persists a snapshot and retrieves it after graph and map changes', async () => {
    const map = await createMap()
    await addService(map.id, 0, 'auth', 'critical')
    await addService(map.id, 1, 'payment')
    const withServices = await addService(map.id, 2, 'frontend')
    const [auth, payment, frontend] = withServices.services.map(
      (service: { id: string }) => service.id,
    )
    await addDependency(map.id, 3, payment, auth)
    await addDependency(map.id, 4, frontend, payment)
    const path = `/api/maps/${map.id}/analyses`
    const input = {
      revision: 5,
      targetServiceId: auth,
      changeType: 'breaking-change',
      description: 'Token change',
    }
    await api
      .post(path)
      .send({ ...input, revision: 4 })
      .expect(409)
    await api
      .post(path)
      .send({ ...input, targetServiceId: new Types.ObjectId().toString() })
      .expect(404)
    const created = await api.post(path).send(input).expect(201)
    const report = created.body.data
    expect(report).toMatchObject({
      mapId: map.id,
      mapRevision: 5,
      mapName: 'E-commerce',
      targetService: { id: auth, name: 'auth' },
      riskLevel: 'critical',
      directlyAffected: [{ id: payment, distance: 1 }],
      indirectlyAffected: [{ id: frontend, distance: 2 }],
      unaffected: [],
    })
    expect(
      report.indirectlyAffected[0].dependencyPath.map(
        ({ id }: { id: string }) => id,
      ),
    ).toEqual([frontend, payment, auth])
    expect(await Analysis.countDocuments({ mapId: map.id })).toBe(1)
    expect(report.verificationChecklist).toEqual([
      expect.objectContaining({ serviceId: auth, relationship: 'target' }),
      expect.objectContaining({ serviceId: payment, relationship: 'direct' }),
      expect.objectContaining({
        serviceId: frontend,
        relationship: 'indirect',
        action: expect.stringContaining('frontend -> payment -> auth'),
      }),
    ])
    await api
      .patch(`/api/maps/${map.id}/services/${auth}`)
      .send({ revision: 5, name: 'Renamed' })
      .expect(200)
    await api
      .delete(`/api/maps/${map.id}/services/${payment}`)
      .send({ revision: 6 })
      .expect(200)
    const stored = await api.get(`/api/analyses/${report.id}`).expect(200)
    expect(stored.body.data).toEqual(report)
    await api.delete(`/api/maps/${map.id}`).send({ revision: 7 }).expect(200)
    await api.get(`/api/maps/${map.id}`).expect(404)
    const history = await api.get(`${path}?limit=1&offset=0`).expect(200)
    expect(history.body.data).toMatchObject({
      items: [report],
      total: 1,
      limit: 1,
      offset: 0,
    })
    const emptyPage = await api.get(`${path}?limit=1&offset=1`).expect(200)
    expect(emptyPage.body.data).toMatchObject({ items: [], total: 1 })
  })

  it('returns an empty history for a new map and 404 for unknown resources', async () => {
    const map = await createMap()
    const response = await api.get(`/api/maps/${map.id}/analyses`).expect(200)
    expect(response.body.data).toMatchObject({ items: [], total: 0 })
    await api.get(`/api/maps/${map.id}/analyses?limit=0`).expect(400)
    await api.get(`/api/maps/${new Types.ObjectId()}/analyses`).expect(404)
    await api.get(`/api/analyses/${new Types.ObjectId()}`).expect(404)
  })
})

describe('database availability', () => {
  it('returns a structured 503 while disconnected', async () => {
    await mongoose.disconnect()
    try {
      const response = await api.get('/api/maps').expect(503)
      expect(response.body.error.code).toBe('DATABASE_UNAVAILABLE')
    } finally {
      await mongoose.connect(database.getUri())
    }
  })
})
