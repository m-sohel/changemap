import type { ArchitectureGraph, Service } from './types.js'

export type GraphErrorCode =
  | 'DUPLICATE_SERVICE_ID'
  | 'DUPLICATE_SERVICE_IDENTIFIER'
  | 'SERVICE_NOT_FOUND'
  | 'SELF_DEPENDENCY'
  | 'DUPLICATE_DEPENDENCY'

export class GraphValidationError extends Error {
  constructor(
    public readonly code: GraphErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'GraphValidationError'
  }
}

export interface DependencyGraph {
  services: ReadonlyMap<string, Service>
  reverseAdjacency: ReadonlyMap<string, readonly string[]>
}

export function buildDependencyGraph(
  graph: ArchitectureGraph,
): DependencyGraph {
  const services = new Map<string, Service>()
  const identifiers = new Set<string>()
  const outgoing = new Map<string, Set<string>>()
  const reverseAdjacency = new Map<string, string[]>()

  for (const service of graph.services) {
    if (services.has(service.id)) {
      throw new GraphValidationError(
        'DUPLICATE_SERVICE_ID',
        `Duplicate service ID: ${service.id}`,
      )
    }
    if (identifiers.has(service.identifier)) {
      throw new GraphValidationError(
        'DUPLICATE_SERVICE_IDENTIFIER',
        `Duplicate service identifier: ${service.identifier}`,
      )
    }
    services.set(service.id, service)
    identifiers.add(service.identifier)
    outgoing.set(service.id, new Set())
    reverseAdjacency.set(service.id, [])
  }

  for (const { sourceServiceId, targetServiceId } of graph.dependencies) {
    const targets = outgoing.get(sourceServiceId)
    if (!targets || !services.has(targetServiceId)) {
      throw new GraphValidationError(
        'SERVICE_NOT_FOUND',
        `Dependency references an unknown service: ${sourceServiceId} → ${targetServiceId}`,
      )
    }
    if (sourceServiceId === targetServiceId) {
      throw new GraphValidationError(
        'SELF_DEPENDENCY',
        'A service cannot depend on itself.',
      )
    }
    if (targets.has(targetServiceId)) {
      throw new GraphValidationError(
        'DUPLICATE_DEPENDENCY',
        `Dependency already exists: ${sourceServiceId} → ${targetServiceId}`,
      )
    }
    targets.add(targetServiceId)
  }

  // Iterate sources in stored service order to resolve equally short paths
  // consistently, even if dependencies are reordered.
  for (const [source, targets] of outgoing) {
    for (const target of targets) {
      reverseAdjacency.get(target)!.push(source)
    }
  }

  return { services, reverseAdjacency }
}
