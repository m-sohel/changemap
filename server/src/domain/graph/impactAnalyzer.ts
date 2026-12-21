import {
  buildDependencyGraph,
  GraphValidationError,
} from './dependencyGraph.js'
import { calculateRisk } from './riskCalculator.js'
import type {
  AffectedService,
  ArchitectureGraph,
  ImpactReport,
  Service,
  ServiceSnapshot,
} from './types.js'

function snapshot(service: Service): ServiceSnapshot {
  const { id, name, type, criticality } = service
  return { id, name, type, criticality }
}

export function analyzeImpact(
  graph: ArchitectureGraph,
  targetServiceId: string,
): ImpactReport {
  const { services, reverseAdjacency } = buildDependencyGraph(graph)
  const target = services.get(targetServiceId)

  if (!target) {
    throw new GraphValidationError(
      'SERVICE_NOT_FOUND',
      `Target service not found: ${targetServiceId}`,
    )
  }

  const queue = [targetServiceId]
  const distances = new Map<string, number>([[targetServiceId, 0]])
  const predecessors = new Map<string, string>()

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]
    const distance = distances.get(current)!

    for (const dependent of reverseAdjacency.get(current)!) {
      if (distances.has(dependent)) continue

      distances.set(dependent, distance + 1)
      predecessors.set(dependent, current)
      queue.push(dependent)
    }
  }

  const directlyAffected: AffectedService[] = []
  const indirectlyAffected: AffectedService[] = []

  // BFS order guarantees nondecreasing distance. Follow predecessors along
  // the original dependency direction, from each affected service to target.
  for (const id of queue.slice(1)) {
    const distance = distances.get(id)!
    const dependencyPath = []
    let current: string | undefined = id

    while (current !== undefined) {
      const service = services.get(current)!
      dependencyPath.push({ id: service.id, name: service.name })
      current = predecessors.get(current)
    }

    const affected = {
      ...snapshot(services.get(id)!),
      distance,
      dependencyPath,
    }
    if (distance === 1) {
      directlyAffected.push(affected)
    } else {
      indirectlyAffected.push(affected)
    }
  }

  const unaffected = [...services.values()]
    .filter((service) => !distances.has(service.id))
    .map(snapshot)
  const targetService = snapshot(target)

  return {
    targetService,
    directlyAffected,
    indirectlyAffected,
    unaffected,
    ...calculateRisk(targetService, [
      ...directlyAffected,
      ...indirectlyAffected,
    ]),
  }
}
