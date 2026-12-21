import type { AffectedService, ImpactReport } from './types.js'

export type VerificationRelationship = 'target' | 'direct' | 'indirect'

export interface VerificationStep {
  serviceId: string
  serviceName: string
  relationship: VerificationRelationship
  action: string
}

function affectedServiceStep(
  service: AffectedService,
  relationship: 'direct' | 'indirect',
): VerificationStep {
  const path = service.dependencyPath.map(({ name }) => name).join(' -> ')
  const action =
    relationship === 'direct'
      ? `Verify ${service.name} still integrates correctly with the changed target service.`
      : `Run an end-to-end check for ${service.name} along the dependency path ${path}.`

  return {
    serviceId: service.id,
    serviceName: service.name,
    relationship,
    action,
  }
}

export function generateVerificationChecklist(
  report: ImpactReport,
): VerificationStep[] {
  return [
    {
      serviceId: report.targetService.id,
      serviceName: report.targetService.name,
      relationship: 'target',
      action: `Run the unit and integration tests for ${report.targetService.name}, then verify the changed behavior.`,
    },
    ...report.directlyAffected.map((service) =>
      affectedServiceStep(service, 'direct'),
    ),
    ...report.indirectlyAffected.map((service) =>
      affectedServiceStep(service, 'indirect'),
    ),
  ]
}
