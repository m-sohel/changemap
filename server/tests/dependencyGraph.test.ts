import { describe, expect, it } from 'vitest'
import {
  buildDependencyGraph,
  GraphValidationError,
} from '../src/domain/graph/dependencyGraph.js'
import type { ArchitectureGraph, Service } from '../src/domain/graph/types.js'

function service(id: string): Service {
  return {
    id,
    name: id,
    identifier: id,
    type: 'backend',
    criticality: 'medium',
  }
}

const a = service('a')
const b = service('b')

describe('buildDependencyGraph', () => {
  it('indexes incoming edges and includes services without dependents', () => {
    const graph = buildDependencyGraph({
      services: [a, b],
      dependencies: [{ sourceServiceId: 'a', targetServiceId: 'b' }],
    })

    expect(graph.services.get('a')).toEqual(a)
    expect(graph.reverseAdjacency.get('a')).toEqual([])
    expect(graph.reverseAdjacency.get('b')).toEqual(['a'])
  })

  it('accepts cycles', () => {
    const graph = buildDependencyGraph({
      services: [a, b],
      dependencies: [
        { sourceServiceId: 'a', targetServiceId: 'b' },
        { sourceServiceId: 'b', targetServiceId: 'a' },
      ],
    })

    expect(graph.reverseAdjacency.get('a')).toEqual(['b'])
    expect(graph.reverseAdjacency.get('b')).toEqual(['a'])
  })

  it.each<{
    name: string
    graph: ArchitectureGraph
    code: GraphValidationError['code']
  }>([
    {
      name: 'duplicate service ID',
      graph: { services: [a, { ...b, id: 'a' }], dependencies: [] },
      code: 'DUPLICATE_SERVICE_ID',
    },
    {
      name: 'duplicate service identifier',
      graph: { services: [a, { ...b, identifier: 'a' }], dependencies: [] },
      code: 'DUPLICATE_SERVICE_IDENTIFIER',
    },
    {
      name: 'unknown source',
      graph: {
        services: [a],
        dependencies: [{ sourceServiceId: 'b', targetServiceId: 'a' }],
      },
      code: 'SERVICE_NOT_FOUND',
    },
    {
      name: 'unknown target',
      graph: {
        services: [a],
        dependencies: [{ sourceServiceId: 'a', targetServiceId: 'b' }],
      },
      code: 'SERVICE_NOT_FOUND',
    },
    {
      name: 'self-dependency',
      graph: {
        services: [a],
        dependencies: [{ sourceServiceId: 'a', targetServiceId: 'a' }],
      },
      code: 'SELF_DEPENDENCY',
    },
    {
      name: 'duplicate dependency',
      graph: {
        services: [a, b],
        dependencies: [
          { sourceServiceId: 'a', targetServiceId: 'b' },
          { sourceServiceId: 'a', targetServiceId: 'b' },
        ],
      },
      code: 'DUPLICATE_DEPENDENCY',
    },
  ])('rejects $name', ({ graph, code }) => {
    expect(() => buildDependencyGraph(graph)).toThrow(GraphValidationError)
    expect(() => buildDependencyGraph(graph)).toThrow(
      expect.objectContaining({ code }),
    )
  })
})
