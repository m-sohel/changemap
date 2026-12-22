import { Router } from 'express'
import mongoose from 'mongoose'
import { ApiError } from '../middleware/errors.js'
import {
  createAnalysisSchema,
  createDependencySchema,
  createMapSchema,
  createServiceSchema,
  historyQuerySchema,
  objectId,
  revisionSchema,
  updateMapSchema,
  updateServiceSchema,
} from '../schemas/requests.js'
import * as maps from '../services/maps.js'
import * as analyses from '../services/analyses.js'

export const apiRouter = Router()

apiRouter.use((_request, _response, next) => {
  if (mongoose.connection.readyState !== 1) {
    next(
      new ApiError(
        503,
        'DATABASE_UNAVAILABLE',
        'Database is unavailable. Try again later.',
      ),
    )
    return
  }
  next()
})

apiRouter.get('/maps', async (_request, response) => {
  response.json({ success: true, data: await maps.listMaps() })
})

apiRouter.post('/maps', async (request, response) => {
  response.status(201).json({
    success: true,
    data: await maps.createMap(createMapSchema.parse(request.body)),
  })
})

apiRouter.post('/maps/demo', async (_request, response) => {
  response.status(201).json({ success: true, data: await maps.createDemoMap() })
})

apiRouter.get('/maps/:mapId', async (request, response) => {
  response.json({
    success: true,
    data: maps.mapResponse(
      await maps.getMap(objectId.parse(request.params.mapId)),
    ),
  })
})

apiRouter.patch('/maps/:mapId', async (request, response) => {
  response.json({
    success: true,
    data: await maps.updateMap(
      objectId.parse(request.params.mapId),
      updateMapSchema.parse(request.body),
    ),
  })
})

apiRouter.delete('/maps/:mapId', async (request, response) => {
  const { revision } = revisionSchema.parse(request.body)
  response.json({
    success: true,
    data: await maps.deleteMap(objectId.parse(request.params.mapId), revision),
  })
})

apiRouter.post('/maps/:mapId/services', async (request, response) => {
  response.status(201).json({
    success: true,
    data: await maps.createService(
      objectId.parse(request.params.mapId),
      createServiceSchema.parse(request.body),
    ),
  })
})

apiRouter.patch(
  '/maps/:mapId/services/:serviceId',
  async (request, response) => {
    response.json({
      success: true,
      data: await maps.updateService(
        objectId.parse(request.params.mapId),
        objectId.parse(request.params.serviceId),
        updateServiceSchema.parse(request.body),
      ),
    })
  },
)

apiRouter.delete(
  '/maps/:mapId/services/:serviceId',
  async (request, response) => {
    const { revision } = revisionSchema.parse(request.body)
    response.json({
      success: true,
      data: await maps.deleteService(
        objectId.parse(request.params.mapId),
        objectId.parse(request.params.serviceId),
        revision,
      ),
    })
  },
)

apiRouter.post('/maps/:mapId/dependencies', async (request, response) => {
  response.status(201).json({
    success: true,
    data: await maps.createDependency(
      objectId.parse(request.params.mapId),
      createDependencySchema.parse(request.body),
    ),
  })
})

apiRouter.delete(
  '/maps/:mapId/dependencies/:dependencyId',
  async (request, response) => {
    const { revision } = revisionSchema.parse(request.body)
    response.json({
      success: true,
      data: await maps.deleteDependency(
        objectId.parse(request.params.mapId),
        objectId.parse(request.params.dependencyId),
        revision,
      ),
    })
  },
)

apiRouter.post('/maps/:mapId/analyses', async (request, response) => {
  response.status(201).json({
    success: true,
    data: await analyses.createAnalysis(
      objectId.parse(request.params.mapId),
      createAnalysisSchema.parse(request.body),
    ),
  })
})

apiRouter.get('/maps/:mapId/analyses', async (request, response) => {
  const { limit, offset } = historyQuerySchema.parse(request.query)
  response.json({
    success: true,
    data: await analyses.listAnalyses(
      objectId.parse(request.params.mapId),
      limit,
      offset,
    ),
  })
})

apiRouter.get('/analyses/:analysisId', async (request, response) => {
  response.json({
    success: true,
    data: await analyses.getAnalysis(objectId.parse(request.params.analysisId)),
  })
})
