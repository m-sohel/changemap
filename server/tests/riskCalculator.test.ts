import { describe, expect, it } from 'vitest'
import { calculateRisk } from '../src/domain/graph/riskCalculator.js'
import type { Criticality, ServiceSnapshot } from '../src/domain/graph/types.js'

function service(
  id: string,
  criticality: Criticality = 'medium',
): ServiceSnapshot {
  return { id, name: id, type: 'backend', criticality }
}

describe('calculateRisk', () => {
  it('classifies an isolated low/medium-criticality target as low risk', () => {
    expect(calculateRisk(service('target', 'low'), [])).toMatchObject({
      riskLevel: 'low',
      riskReasons: [expect.any(String)],
    })
    expect(calculateRisk(service('target'), []).riskLevel).toBe('low')
  })

  it('assigns medium risk for at least one ordinary affected service', () => {
    expect(
      calculateRisk(service('target'), [service('dependent')]).riskLevel,
    ).toBe('medium')
  })

  it('assigns high risk to a high-criticality target even with no dependents', () => {
    const result = calculateRisk(service('target', 'high'), [])
    expect(result.riskLevel).toBe('high')
    expect(result.riskReasons[0]).toContain('target')
  })

  it('assigns high risk to a high-criticality dependent', () => {
    const result = calculateRisk(service('target'), [
      service('dependent', 'high'),
    ])
    expect(result.riskLevel).toBe('high')
    expect(result.riskReasons[0]).toContain('dependent')
  })

  it('applies the threshold of five affected services, excluding the target', () => {
    const affected = Array.from({ length: 5 }, (_, i) =>
      service(`dependent-${i}`),
    )
    expect(
      calculateRisk(service('target'), affected.slice(0, 4)).riskLevel,
    ).toBe('medium')
    const result = calculateRisk(service('target'), affected)
    expect(result.riskLevel).toBe('high')
    expect(result.riskReasons[0]).toContain('5')
  })

  it('assigns critical risk to an isolated critical target', () => {
    expect(calculateRisk(service('target', 'critical'), []).riskLevel).toBe(
      'critical',
    )
  })

  it('prioritizes criticality over high criticality and the affected-service threshold', () => {
    const result = calculateRisk(service('target', 'high'), [
      service('critical-service', 'critical'),
      service('a'),
      service('b'),
      service('c'),
      service('d'),
    ])
    expect(result.riskLevel).toBe('critical')
    expect(result.riskReasons).toEqual([
      'critical-service is a critical service.',
    ])
  })
})
