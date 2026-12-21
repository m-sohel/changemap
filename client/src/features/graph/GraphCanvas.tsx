import { useEffect, useMemo, useState } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position as HandlePosition,
  ReactFlow,
  useNodesInitialized,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type NodeProps,
} from '@xyflow/react'
import {
  AppWindow,
  Box,
  Cable,
  Database,
  Globe2,
  Layers,
  RadioTower,
  Server,
} from 'lucide-react'
import '@xyflow/react/dist/style.css'
import {
  SERVICE_LABELS,
  type AnalysisReport,
  type ArchitectureMap,
  type Position,
  type Service,
  type ServiceType,
} from '../../api/types'

export const SERVICE_ICONS = {
  frontend: AppWindow,
  backend: Server,
  database: Database,
  gateway: Cable,
  queue: RadioTower,
  external: Globe2,
  cache: Layers,
} satisfies Record<ServiceType, typeof Box>
type Impact = 'target' | 'direct' | 'indirect' | 'unaffected' | 'normal'
const IMPACT_LABELS: Record<Impact, string> = {
  target: 'Target',
  direct: 'Direct impact',
  indirect: 'Indirect impact',
  unaffected: 'Unaffected',
  normal: '',
}
const COLORS: Record<Impact, string> = {
  target: '#68a8ff',
  direct: '#f87171',
  indirect: '#f3b557',
  unaffected: '#657185',
  normal: '#526176',
}
type ServiceNode = Node<{ service: Service; impact: Impact }, 'service'>

function ServiceNodeView({ data, selected }: NodeProps<ServiceNode>) {
  const { service, impact } = data
  const Icon = SERVICE_ICONS[service.type]
  return (
    <div
      className={`service-node impact-${impact} ${selected ? 'node-selected' : ''}`}
    >
      <Handle
        type="target"
        position={HandlePosition.Left}
        className="node-handle"
      />
      <div className="node-top">
        <div className="node-icon">
          <Icon size={18} />
        </div>
        <div className="node-title">
          <strong>{service.name}</strong>
          <span>{SERVICE_LABELS[service.type]}</span>
        </div>
        <span
          title={`${service.criticality} criticality`}
          className={`critical-dot critical-${service.criticality}`}
        />
      </div>
      <div className="node-foot">
        <span>{service.criticality} criticality</span>
        {impact !== 'normal' && (
          <span className="impact-label">{IMPACT_LABELS[impact]}</span>
        )}
      </div>
      <Handle
        type="source"
        position={HandlePosition.Right}
        className="node-handle"
      />
    </div>
  )
}
const nodeTypes = { service: ServiceNodeView }

function FitGraph({ structure }: { structure: string }) {
  const initialized = useNodesInitialized()
  const { fitView } = useReactFlow()
  useEffect(() => {
    if (!initialized) return
    const timer = window.setTimeout(
      () => void fitView({ padding: 0.2, maxZoom: 1.15 }),
      80,
    )
    return () => window.clearTimeout(timer)
  }, [initialized, structure, fitView])
  return null
}

function layout(map: ArchitectureMap) {
  const incoming = new Map(map.services.map((service) => [service.id, 0]))
  const outgoing = new Map(
    map.services.map((service) => [service.id, [] as string[]]),
  )
  for (const dependency of map.dependencies) {
    incoming.set(
      dependency.targetServiceId,
      (incoming.get(dependency.targetServiceId) ?? 0) + 1,
    )
    outgoing.get(dependency.sourceServiceId)?.push(dependency.targetServiceId)
  }
  const queue = map.services
    .filter((service) => incoming.get(service.id) === 0)
    .map((service) => service.id)
  const levels = new Map(queue.map((id) => [id, 0]))
  for (let index = 0; index < queue.length; index++) {
    const source = queue[index]
    for (const target of outgoing.get(source) ?? []) {
      levels.set(
        target,
        Math.max(levels.get(target) ?? 0, (levels.get(source) ?? 0) + 1),
      )
      const remaining = (incoming.get(target) ?? 0) - 1
      incoming.set(target, remaining)
      if (remaining === 0) queue.push(target)
    }
  }
  const rows = new Map<number, number>()
  return new Map(
    map.services.map((service, index) => {
      const column = levels.get(service.id) ?? index % 4
      const row = rows.get(column) ?? 0
      rows.set(column, row + 1)
      return [service.id, { x: column * 280, y: row * 130 }]
    }),
  )
}

export function GraphCanvas({
  map,
  selectedService,
  selectedDependency,
  report,
  busy,
  onSelectService,
  onSelectDependency,
  onConnect,
  onMove,
  onClearSelection,
}: {
  map: ArchitectureMap
  selectedService?: string
  selectedDependency?: string
  report: AnalysisReport | null
  busy: boolean
  onSelectService: (id: string) => void
  onSelectDependency: (id: string) => void
  onConnect: (source: string, target: string) => void
  onMove: (id: string, position: Position) => Promise<void>
  onClearSelection: () => void
}) {
  const [dragPositions, setDragPositions] = useState<Record<string, Position>>(
    {},
  )
  const [measurements, setMeasurements] = useState<
    Record<string, { width: number; height: number }>
  >({})
  const positions = useMemo(() => layout(map), [map])
  const impact = useMemo(() => {
    const values = new Map<string, Impact>()
    if (report) {
      for (const service of report.directlyAffected)
        values.set(service.id, 'direct')
      for (const service of report.indirectlyAffected)
        values.set(service.id, 'indirect')
      for (const service of report.unaffected)
        values.set(service.id, 'unaffected')
      values.set(report.targetService.id, 'target')
    }
    return values
  }, [report])
  const highlightedEdges = useMemo(() => {
    const edges = new Set<string>()
    for (const service of [
      ...(report?.directlyAffected ?? []),
      ...(report?.indirectlyAffected ?? []),
    ]) {
      for (let index = 0; index < service.dependencyPath.length - 1; index++) {
        edges.add(
          `${service.dependencyPath[index].id}:${service.dependencyPath[index + 1].id}`,
        )
      }
    }
    return edges
  }, [report])
  const nodes: ServiceNode[] = map.services.map((service) => ({
    id: service.id,
    type: 'service',
    position:
      dragPositions[service.id] ??
      service.position ??
      positions.get(service.id)!,
    selected: selectedService === service.id,
    measured: measurements[service.id],
    data: { service, impact: impact.get(service.id) ?? 'normal' },
  }))
  const edges: Edge[] = map.dependencies.map((dependency) => {
    const highlighted = highlightedEdges.has(
      `${dependency.sourceServiceId}:${dependency.targetServiceId}`,
    )
    const color = highlighted
      ? COLORS[impact.get(dependency.sourceServiceId) ?? 'normal']
      : '#526176'
    return {
      id: dependency.id,
      source: dependency.sourceServiceId,
      target: dependency.targetServiceId,
      type: 'smoothstep',
      selected: selectedDependency === dependency.id,
      animated: highlighted,
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
      style: {
        stroke: color,
        strokeWidth:
          highlighted || selectedDependency === dependency.id ? 2.5 : 1.5,
      },
    }
  })
  function changeNodes(changes: NodeChange<ServiceNode>[]) {
    const dimensions = changes.filter(
      (change) => change.type === 'dimensions' && change.dimensions,
    )
    if (dimensions.length > 0)
      setMeasurements((previous) => {
        const next = { ...previous }
        let changed = false
        for (const change of dimensions) {
          if (change.type !== 'dimensions' || !change.dimensions) continue
          const { width, height } = change.dimensions
          if (
            previous[change.id]?.width !== width ||
            previous[change.id]?.height !== height
          ) {
            next[change.id] = { width, height }
            changed = true
          }
        }
        return changed ? next : previous
      })
    const moving = changes.filter(
      (change) => change.type === 'position' && change.position !== undefined,
    )
    if (moving.length > 0)
      setDragPositions((previous) => {
        const next = { ...previous }
        for (const change of moving)
          if (change.type === 'position' && change.position)
            next[change.id] = change.position
        return next
      })
  }
  function connect(connection: Connection) {
    if (connection.source && connection.target && !busy)
      onConnect(connection.source, connection.target)
  }
  return (
    <div className="graph-canvas">
      <ReactFlow<ServiceNode, Edge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={changeNodes}
        onConnect={connect}
        onNodeClick={(_event, node) => onSelectService(node.id)}
        onEdgeClick={(_event, edge) => onSelectDependency(edge.id)}
        onPaneClick={onClearSelection}
        onNodeDragStop={async (_event, node) => {
          await onMove(node.id, node.position)
          setDragPositions((previous) => {
            const next = { ...previous }
            delete next[node.id]
            return next
          })
        }}
        nodesDraggable={!busy}
        nodesConnectable={!busy}
        deleteKeyCode={null}
        fitView
        fitViewOptions={{ padding: 0.25, maxZoom: 1.15 }}
        minZoom={0.15}
        maxZoom={2}
        colorMode="dark"
        proOptions={{ hideAttribution: true }}
      >
        <FitGraph
          structure={`${map.services.map(({ id }) => id).join(',')}:${map.dependencies.map(({ id }) => id).join(',')}`}
        />
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1}
          color="#303a4a"
        />
        <Controls showInteractive={false} />
        {nodes.length > 0 && (
          <MiniMap<ServiceNode>
            nodeColor={(node) => COLORS[node.data.impact]}
            nodeStrokeWidth={2}
            pannable
            zoomable
            maskColor="rgba(9,14,23,0.65)"
          />
        )}
      </ReactFlow>
      {map.services.length === 0 && (
        <div className="graph-empty">
          <Server size={35} />
          <h3>Your graph starts here</h3>
          <p>Add a service to begin mapping your architecture.</p>
        </div>
      )}
    </div>
  )
}
