import type { RiskAssessment, ServiceSnapshot } from './types.js'

export function calculateRisk(
  target: ServiceSnapshot,
  affected: readonly ServiceSnapshot[],
): RiskAssessment {
  const involved = [target, ...affected]
  const critical = involved.filter(
    (service) => service.criticality === 'critical',
  )

  if (critical.length > 0) {
    return {
      riskLevel: 'critical',
      riskReasons: critical.map(
        (service) => `${service.name} is a critical service.`,
      ),
    }
  }

  const high = involved.filter((service) => service.criticality === 'high')
  const riskReasons = high.map(
    (service) => `${service.name} is a high-criticality service.`,
  )

  if (affected.length >= 5) {
    riskReasons.push(
      `${affected.length} dependent services may be affected (threshold: 5).`,
    )
  }

  if (riskReasons.length > 0) {
    return { riskLevel: 'high', riskReasons }
  }

  if (affected.length > 0) {
    return {
      riskLevel: 'medium',
      riskReasons: [`${affected.length} dependent service(s) may be affected.`],
    }
  }

  return {
    riskLevel: 'low',
    riskReasons: [
      'No dependent services are affected, and the target has low or medium criticality.',
    ],
  }
}
