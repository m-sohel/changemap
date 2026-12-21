import { describe, expect, it } from 'vitest'
import { analyzeImpact } from '../src/domain/graph/impactAnalyzer.js'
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

const graph: ArchitectureGraph = {
  services: [
    service('frontend', 'high'),
    service('gateway', 'high'),
    service('order', 'high'),
    service('payment', 'critical'),
    service('auth', 'critical'),
    service('inventory', 'high'),
    service('notification'),
    service('database', 'critical'),
  ],
  dependencies: [
    dependency('frontend', 'gateway'),
    dependency('gateway', 'order'),
    dependency('order', 'payment'),
    dependency('payment', 'auth'),
    dependency('order', 'inventory'),
    dependency('notification', 'payment'),
    dependency('auth', 'database'),
  ],
}

describe('analyzeImpact', () => {
  it('walks reverse edges, classifies by distance, and explains the e-commerce example', () => {
    const result = analyzeImpact(graph, 'auth')

    expect(result.targetService.id).toBe('auth')
    expect(
      result.directlyAffected.map(({ id, distance }) => [id, distance]),
    ).toEqual([['payment', 1]])
    expect(
      result.indirectlyAffected.map(({ id, distance }) => [id, distance]),
    ).toEqual([
      ['order', 2],
      ['notification', 2],
      ['gateway', 3],
      ['frontend', 4],
    ])
    expect(result.unaffected.map(({ id }) => id)).toEqual([
      'inventory',
      'database',
    ])
    expect(
      result.indirectlyAffected[3].dependencyPath.map(({ id }) => id),
    ).toEqual(['frontend', 'gateway', 'order', 'payment', 'auth'])
    expect(result.riskLevel).toBe('critical')
  })

  it('keeps dependencies of the target unaffected when they do not depend on it', () => {
    const result = analyzeImpact(graph, 'frontend')

    expect(result.directlyAffected).toEqual([])
    expect(result.indirectlyAffected).toEqual([])
    expect(result.unaffected).toHaveLength(7)
    expect(result.riskLevel).toBe('high')
  })

  it('selects a shortest path and counts a service once when multiple paths exist', () => {
    const result = analyzeImpact(
      {
        services: [service('a'), service('b'), service('c'), service('target')],
        dependencies: [
          dependency('a', 'b'),
          dependency('b', 'c'),
          dependency('c', 'target'),
          dependency('a', 'target'),
        ],
      },
      'target',
    )

    expect(result.directlyAffected.map(({ id }) => id)).toEqual(['a', 'c'])
    expect(result.indirectlyAffected.map(({ id }) => id)).toEqual(['b'])
    expect(
      result.directlyAffected[0].dependencyPath.map(({ id }) => id),
    ).toEqual(['a', 'target'])
  })

  it('selects a stable shortest path regardless of dependency order', () => {
    const services = ['a', 'b', 'c', 'target'].map((id) => service(id))
    const dependencies = [
      dependency('a', 'b'),
      dependency('a', 'c'),
      dependency('b', 'target'),
      dependency('c', 'target'),
    ]

    const first = analyzeImpact({ services, dependencies }, 'target')
    const second = analyzeImpact(
      { services, dependencies: [...dependencies].reverse() },
      'target',
    )

    expect(first).toEqual(second)
    expect(
      first.indirectlyAffected[0].dependencyPath.map(({ id }) => id),
    ).toEqual(['a', 'b', 'target'])
  })

  it('terminates on cycles and never marks the target as affected', () => {
    const result = analyzeImpact(
      {
        services: [
          service('a'),
          service('b'),
          service('c'),
          service('isolated'),
        ],
        dependencies: [
          dependency('a', 'b'),
          dependency('b', 'c'),
          dependency('c', 'a'),
        ],
      },
      'a',
    )

    expect(result.directlyAffected.map(({ id }) => id)).toEqual(['c'])
    expect(result.indirectlyAffected.map(({ id }) => id)).toEqual(['b'])
    expect(result.unaffected.map(({ id }) => id)).toEqual(['isolated'])
    expect(
      result.indirectlyAffected[0].dependencyPath.map(({ id }) => id),
    ).toEqual(['b', 'c', 'a'])
  })

  it('returns a low-risk report for a single low-criticality service', () => {
    const result = analyzeImpact(
      { services: [service('a', 'low')], dependencies: [] },
      'a',
    )

    expect(result).toMatchObject({
      directlyAffected: [],
      indirectlyAffected: [],
      unaffected: [],
      riskLevel: 'low',
    })
  })

  it('rejects a missing target, including an empty architecture', () => {
    expect(() => analyzeImpact(graph, 'missing')).toThrow(
      expect.objectContaining({ code: 'SERVICE_NOT_FOUND' }),
    )
    expect(() =>
      analyzeImpact({ services: [], dependencies: [] }, 'missing'),
    ).toThrow(expect.objectContaining({ code: 'SERVICE_NOT_FOUND' }))
  })

  it('returns independent snapshots of services and explanation paths', () => {
    const source = service('a')
    const target = service('b')
    const isolated = service('c')
    const result = analyzeImpact(
      {
        services: [source, target, isolated],
        dependencies: [dependency('a', 'b')],
      },
      'b',
    )

    source.name = 'Changed source'
    target.name = 'Changed target'
    isolated.name = 'Changed isolated'

    expect(result.directlyAffected[0].name).toBe('a')
    expect(result.targetService.name).toBe('b')
    expect(result.unaffected[0].name).toBe('c')
    expect(result.directlyAffected[0].dependencyPath).toEqual([
      { id: 'a', name: 'a' },
      { id: 'b', name: 'b' },
    ])
  })
})
