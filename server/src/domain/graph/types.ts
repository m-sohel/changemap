export const SERVICE_TYPES = [
  'frontend',
  'backend',
  'database',
  'gateway',
  'queue',
  'external',
  'cache',
] as const

export const CRITICALITY_LEVELS = ['low', 'medium', 'high', 'critical'] as const

export type ServiceType = (typeof SERVICE_TYPES)[number]
export type Criticality = (typeof CRITICALITY_LEVELS)[number]

export interface Service {
  id: string
  name: string
  identifier: string
  type: ServiceType
  criticality: Criticality
}

/** The source relies on the target. */
export interface Dependency {
  sourceServiceId: string
  targetServiceId: string
}

export interface ArchitectureGraph {
  services: readonly Service[]
  dependencies: readonly Dependency[]
}

export interface ServiceSnapshot {
  id: string
  name: string
  type: ServiceType
  criticality: Criticality
}

export interface PathService {
  id: string
  name: string
}

export interface AffectedService extends ServiceSnapshot {
  distance: number
  dependencyPath: PathService[]
}

export interface RiskAssessment {
  riskLevel: Criticality
  riskReasons: string[]
}

export interface ImpactReport extends RiskAssessment {
  targetService: ServiceSnapshot
  directlyAffected: AffectedService[]
  indirectlyAffected: AffectedService[]
  unaffected: ServiceSnapshot[]
}
