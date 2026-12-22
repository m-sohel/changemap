import type {
  ArchitectureGraph,
  Criticality,
  Service,
  ServiceType,
} from './types.js'

export type IdGenerator = () => string

interface DemoServiceDefinition {
  name: string
  identifier: string
  type: ServiceType
  criticality: Criticality
}

const serviceDefinitions: readonly DemoServiceDefinition[] = [
  {
    name: 'Frontend',
    identifier: 'frontend',
    type: 'frontend',
    criticality: 'high',
  },
  {
    name: 'API Gateway',
    identifier: 'api-gateway',
    type: 'gateway',
    criticality: 'high',
  },
  {
    name: 'Order',
    identifier: 'order',
    type: 'backend',
    criticality: 'high',
  },
  {
    name: 'Payment',
    identifier: 'payment',
    type: 'backend',
    criticality: 'critical',
  },
  {
    name: 'Authentication',
    identifier: 'authentication',
    type: 'backend',
    criticality: 'critical',
  },
  {
    name: 'Inventory',
    identifier: 'inventory',
    type: 'backend',
    criticality: 'high',
  },
  {
    name: 'Notification',
    identifier: 'notification',
    type: 'backend',
    criticality: 'medium',
  },
  {
    name: 'User Database',
    identifier: 'user-database',
    type: 'database',
    criticality: 'critical',
  },
]

export function createDemoArchitecture(
  generateId: IdGenerator,
): ArchitectureGraph {
  const services: Service[] = serviceDefinitions.map((definition) => ({
    id: generateId(),
    ...definition,
  }))
  const serviceIds = new Map(
    services.map(({ identifier, id }) => [identifier, id]),
  )

  const dependencies: ArchitectureGraph['dependencies'] = [
    ['frontend', 'api-gateway'],
    ['api-gateway', 'order'],
    ['order', 'payment'],
    ['payment', 'authentication'],
    ['order', 'inventory'],
    ['notification', 'payment'],
    ['authentication', 'user-database'],
  ].map(([source, target]) => ({
    sourceServiceId: serviceIds.get(source)!,
    targetServiceId: serviceIds.get(target)!,
  }))

  return { services, dependencies }
}
