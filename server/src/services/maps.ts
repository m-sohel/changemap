import { Types } from 'mongoose'
import { buildDependencyGraph } from '../domain/graph/dependencyGraph.js'
import { createDemoArchitecture } from '../domain/graph/demoArchitecture.js'
import { ApiError } from '../middleware/errors.js'
import { ArchitectureMap, type MapRecord } from '../models/ArchitectureMap.js'
import type {
  CreateDependencyInput,
  CreateMapInput,
  CreateServiceInput,
  UpdateMapInput,
  UpdateServiceInput,
} from '../schemas/requests.js'

export const MAX_SERVICES = 100
export const MAX_DEPENDENCIES = 1000

export function mapResponse(map: MapRecord) {
  const { _id, ...fields } = map
  return { id: _id.toString(), ...fields }
}

export async function listMaps() {
  const maps = await ArchitectureMap.find()
    .sort({ updatedAt: -1, _id: -1 })
    .lean()
  return maps.map(
    ({
      _id,
      name,
      description,
      revision,
      services,
      dependencies,
      createdAt,
      updatedAt,
    }) => ({
      id: _id.toString(),
      name,
      description,
      revision,
      serviceCount: services.length,
      dependencyCount: dependencies.length,
      createdAt,
      updatedAt,
    }),
  )
}

export async function createMap(input: CreateMapInput) {
  const map = await ArchitectureMap.create(input)
  return mapResponse(map.toObject())
}

export async function createDemoMap() {
  const generateId = () => new Types.ObjectId().toHexString()
  const graph = createDemoArchitecture(generateId)
  buildDependencyGraph(graph)
  const descriptions: Record<string, string> = {
    frontend: 'Customer storefront and checkout interface.',
    'api-gateway': 'Routes application requests to internal services.',
    order: 'Manages shopping cart checkout and order processing.',
    payment: 'Processes and authorizes customer payments.',
    authentication: 'Validates identities and access tokens.',
    inventory: 'Tracks product availability and stock reservations.',
    notification: 'Sends payment and order notifications.',
    'user-database': 'Stores user account data.',
  }
  const map = await ArchitectureMap.create({
    name: 'E-commerce Platform',
    description:
      'Example architecture for exploring the impact of an authentication service change.',
    services: graph.services.map((service) => ({
      ...service,
      description: descriptions[service.identifier] ?? '',
    })),
    dependencies: graph.dependencies.map((dependency) => ({
      ...dependency,
      id: generateId(),
    })),
  })
  return mapResponse(map.toObject())
}

export async function getMap(id: string): Promise<MapRecord> {
  const map = await ArchitectureMap.findById(id).lean()
  if (!map)
    throw new ApiError(404, 'MAP_NOT_FOUND', 'Architecture map not found.')
  return map
}

export function checkRevision(map: MapRecord, revision: number) {
  if (map.revision !== revision)
    throw new ApiError(
      409,
      'REVISION_CONFLICT',
      'The map has changed. Refresh it and retry.',
    )
}

async function mutateMap(
  id: string,
  revision: number,
  mutate: (map: MapRecord) => void,
) {
  const map = await getMap(id)
  checkRevision(map, revision)
  mutate(map)
  buildDependencyGraph(map)

  // Compare-and-set ensures only one edit can succeed for a revision, including
  // service deletion and cleanup of all incident edges in the same document.
  const updated = await ArchitectureMap.findOneAndUpdate(
    { _id: map._id, revision },
    {
      $set: {
        name: map.name,
        description: map.description,
        services: map.services,
        dependencies: map.dependencies,
      },
      $inc: { revision: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  ).lean()

  if (!updated)
    throw new ApiError(
      409,
      'REVISION_CONFLICT',
      'The map has changed. Refresh it and retry.',
    )
  return mapResponse(updated)
}

export function updateMap(id: string, { revision, ...fields }: UpdateMapInput) {
  return mutateMap(id, revision, (map) => Object.assign(map, fields))
}

export async function deleteMap(id: string, revision: number) {
  const map = await getMap(id)
  checkRevision(map, revision)
  const result = await ArchitectureMap.deleteOne({ _id: map._id, revision })
  if (result.deletedCount !== 1)
    throw new ApiError(
      409,
      'REVISION_CONFLICT',
      'The map has changed. Refresh it and retry.',
    )
  return { id }
}

export function createService(
  mapId: string,
  { revision, ...fields }: CreateServiceInput,
) {
  return mutateMap(mapId, revision, (map) => {
    if (map.services.length >= MAX_SERVICES)
      throw new ApiError(
        400,
        'GRAPH_LIMIT',
        `A map supports up to ${MAX_SERVICES} services.`,
      )
    map.services.push({ id: new Types.ObjectId().toHexString(), ...fields })
  })
}

export function updateService(
  mapId: string,
  serviceId: string,
  { revision, ...fields }: UpdateServiceInput,
) {
  return mutateMap(mapId, revision, (map) => {
    const service = map.services.find(({ id }) => id === serviceId)
    if (!service)
      throw new ApiError(404, 'SERVICE_NOT_FOUND', 'Service not found.')
    Object.assign(service, fields)
  })
}

export function deleteService(
  mapId: string,
  serviceId: string,
  revision: number,
) {
  return mutateMap(mapId, revision, (map) => {
    if (!map.services.some(({ id }) => id === serviceId))
      throw new ApiError(404, 'SERVICE_NOT_FOUND', 'Service not found.')
    map.services = map.services.filter(({ id }) => id !== serviceId)
    map.dependencies = map.dependencies.filter(
      ({ sourceServiceId, targetServiceId }) =>
        sourceServiceId !== serviceId && targetServiceId !== serviceId,
    )
  })
}

export function createDependency(
  mapId: string,
  { revision, ...fields }: CreateDependencyInput,
) {
  return mutateMap(mapId, revision, (map) => {
    if (
      !map.services.some(({ id }) => id === fields.sourceServiceId) ||
      !map.services.some(({ id }) => id === fields.targetServiceId)
    ) {
      throw new ApiError(
        404,
        'SERVICE_NOT_FOUND',
        'Both services must exist in this map.',
      )
    }
    if (map.dependencies.length >= MAX_DEPENDENCIES)
      throw new ApiError(
        400,
        'GRAPH_LIMIT',
        `A map supports up to ${MAX_DEPENDENCIES} dependencies.`,
      )
    map.dependencies.push({ id: new Types.ObjectId().toHexString(), ...fields })
  })
}

export function deleteDependency(
  mapId: string,
  dependencyId: string,
  revision: number,
) {
  return mutateMap(mapId, revision, (map) => {
    if (!map.dependencies.some(({ id }) => id === dependencyId))
      throw new ApiError(404, 'DEPENDENCY_NOT_FOUND', 'Dependency not found.')
    map.dependencies = map.dependencies.filter(({ id }) => id !== dependencyId)
  })
}
