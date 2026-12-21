export const SERVICE_TYPES = [
  'frontend',
  'backend',
  'database',
  'gateway',
  'queue',
  'external',
  'cache',
] as const
export const CRITICALITIES = ['low', 'medium', 'high', 'critical'] as const
export const CHANGE_TYPES = [
  'feature-update',
  'bug-fix',
  'breaking-change',
  'configuration-change',
  'dependency-upgrade',
  'service-failure',
  'other',
] as const

export type ServiceType = (typeof SERVICE_TYPES)[number]
export type Criticality = (typeof CRITICALITIES)[number]
export type ChangeType = (typeof CHANGE_TYPES)[number]

export interface Position {
  x: number
  y: number
}
export interface ServiceInput {
  name: string
  identifier: string
  type: ServiceType
  criticality: Criticality
  description: string
  position?: Position
}
export interface Service extends ServiceInput {
  id: string
}
export interface Dependency {
  id: string
  sourceServiceId: string
  targetServiceId: string
}
export interface MapInput {
  name: string
  description: string
}
export interface MapSummary extends MapInput {
  id: string
  revision: number
  serviceCount: number
  dependencyCount: number
  createdAt: string
  updatedAt: string
}
export interface ArchitectureMap extends MapInput {
  id: string
  revision: number
  services: Service[]
  dependencies: Dependency[]
  createdAt: string
  updatedAt: string
}
export interface PathService {
  id: string
  name: string
}
export interface ServiceSnapshot extends PathService {
  type: ServiceType
  criticality: Criticality
}
export interface AffectedService extends ServiceSnapshot {
  distance: number
  dependencyPath: PathService[]
}
export interface AnalysisInput {
  targetServiceId: string
  changeType: ChangeType
  description: string
}
export interface VerificationStep {
  serviceId: string
  serviceName: string
  relationship: 'target' | 'direct' | 'indirect'
  action: string
}
export interface AnalysisReport extends Omit<AnalysisInput, 'targetServiceId'> {
  id: string
  mapId: string
  mapName: string
  mapRevision: number
  createdAt: string
  targetService: ServiceSnapshot
  directlyAffected: AffectedService[]
  indirectlyAffected: AffectedService[]
  unaffected: ServiceSnapshot[]
  riskLevel: Criticality
  riskReasons: string[]
  verificationChecklist: VerificationStep[]
}
export interface HistoryPage {
  items: AnalysisReport[]
  total: number
  limit: number
  offset: number
}

export const SERVICE_LABELS: Record<ServiceType, string> = {
  frontend: 'Frontend',
  backend: 'Backend service',
  database: 'Database',
  gateway: 'API gateway',
  queue: 'Message queue',
  external: 'External service',
  cache: 'Cache',
}

export function formatLabel(value: string) {
  return value
    .replace(/-/g, ' ')
    .replace(/^./, (letter) => letter.toUpperCase())
}
