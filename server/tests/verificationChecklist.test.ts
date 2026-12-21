import { describe, expect, it } from 'vitest'
import { analyzeImpact } from '../src/domain/graph/impactAnalyzer.js'
import { generateVerificationChecklist } from '../src/domain/graph/verificationChecklist.js'
import type {
  ArchitectureGraph,
  Criticality,
  Dependency,
  Service,
} from '../src/domain/graph/types.js'

function service(id: string, criticality: Criticality = 'medium'): Service {
  return { id, identifier: id, name: id, type: 'backend', criticality }
}

function dependency(
  sourceServiceId: string,
  targetServiceId: string,
): Dependency {
  return { sourceServiceId, targetServiceId }
}

describe('generateVerificationChecklist', () => {
  it('creates a target verification step for an isolated service', () => {
    const graph: ArchitectureGraph = {
      services: [service('catalog')],
      dependencies: [],
    }

    expect(
      generateVerificationChecklist(analyzeImpact(graph, 'catalog')),
    ).toEqual([
      {
        serviceId: 'catalog',
        serviceName: 'catalog',
        relationship: 'target',
        action:
          'Run the unit and integration tests for catalog, then verify the changed behavior.',
      },
    ])
  })

  it('creates actionable steps for the target, directly and indirectly affected services', () => {
    const graph: ArchitectureGraph = {
      services: [
        service('web'),
        service('gateway'),
        service('orders'),
        service('payments'),
      ],
      dependencies: [
        dependency('web', 'gateway'),
        dependency('gateway', 'orders'),
        dependency('orders', 'payments'),
      ],
    }

    expect(
      generateVerificationChecklist(analyzeImpact(graph, 'payments')),
    ).toEqual([
      {
        serviceId: 'payments',
        serviceName: 'payments',
        relationship: 'target',
        action:
          'Run the unit and integration tests for payments, then verify the changed behavior.',
      },
      {
        serviceId: 'orders',
        serviceName: 'orders',
        relationship: 'direct',
        action:
          'Verify orders still integrates correctly with the changed target service.',
      },
      {
        serviceId: 'gateway',
        serviceName: 'gateway',
        relationship: 'indirect',
        action:
          'Run an end-to-end check for gateway along the dependency path gateway -> orders -> payments.',
      },
      {
        serviceId: 'web',
        serviceName: 'web',
        relationship: 'indirect',
        action:
          'Run an end-to-end check for web along the dependency path web -> gateway -> orders -> payments.',
      },
    ])
  })
})
