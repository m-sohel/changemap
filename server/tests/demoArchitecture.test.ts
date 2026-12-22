import { describe, expect, it } from 'vitest'
import { createDemoArchitecture } from '../src/domain/graph/demoArchitecture.js'
import { analyzeImpact } from '../src/domain/graph/impactAnalyzer.js'

function createIdGenerator(prefix: string): () => string {
  let nextId = 0
  return () => `${prefix}-${nextId++}`
}

describe('createDemoArchitecture', () => {
  it('creates the eight e-commerce services and realistic dependency links', () => {
    const graph = createDemoArchitecture(createIdGenerator('demo'))

    expect(graph.services.map(({ name }) => name)).toEqual([
      'Frontend',
      'API Gateway',
      'Order',
      'Payment',
      'Authentication',
      'Inventory',
      'Notification',
      'User Database',
    ])
    expect(new Set(graph.services.map(({ id }) => id)).size).toBe(8)
    expect(graph.dependencies).toHaveLength(7)
  })

  it('uses supplied IDs so each generated map has unique service IDs', () => {
    const generateId = createIdGenerator('map')
    const first = createDemoArchitecture(generateId)
    const second = createDemoArchitecture(generateId)
    const firstIds = new Set(first.services.map(({ id }) => id))

    expect(second.services.every(({ id }) => !firstIds.has(id))).toBe(true)
  })

  it('reports the expected impact when Authentication changes', () => {
    const graph = createDemoArchitecture(createIdGenerator('commerce'))
    const authenticationId = graph.services.find(
      ({ identifier }) => identifier === 'authentication',
    )!.id
    const report = analyzeImpact(graph, authenticationId)

    expect(report.targetService.name).toBe('Authentication')
    expect(report.directlyAffected.map(({ name }) => name)).toEqual(['Payment'])
    expect(report.indirectlyAffected.map(({ name }) => name)).toEqual([
      'Order',
      'Notification',
      'API Gateway',
      'Frontend',
    ])
    expect(report.unaffected.map(({ name }) => name)).toEqual([
      'Inventory',
      'User Database',
    ])
    expect(report.riskLevel).toBe('critical')
  })
})
