import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Clock3,
  GitFork,
  Info,
  Network,
  Pencil,
  Plus,
  ScanLine,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { ApiError, api, errorMessage } from '../../api/client'
import {
  SERVICE_LABELS,
  type AnalysisInput,
  type AnalysisReport,
  type ArchitectureMap,
  type MapInput,
  type Position,
  type ServiceInput,
} from '../../api/types'
import {
  AnalysisForm,
  DependencyForm,
  MapForm,
  ServiceForm,
} from '../../components/forms'
import { Button, ErrorBanner, Loading, Modal } from '../../components/ui'
import { CriticalityBadge, ReportView } from '../analysis/ReportView'
import { HistoryView } from '../analysis/HistoryView'
import { GraphCanvas, SERVICE_ICONS } from '../graph/GraphCanvas'

type Dialog =
  | 'map'
  | 'service'
  | 'edit-service'
  | 'dependency'
  | 'analysis'
  | 'delete-map'
  | 'delete-service'
  | 'delete-dependency'

function MapWorkspace({ mapId }: { mapId: string }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const history = params.get('view') === 'history'
  const [map, setMap] = useState<ArchitectureMap | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [selectedServiceId, setSelectedServiceId] = useState<string>()
  const [selectedDependencyId, setSelectedDependencyId] = useState<string>()
  const [report, setReport] = useState<AnalysisReport | null>(null)
  const [reportVisible, setReportVisible] = useState(false)
  const [search, setSearch] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api
      .getMap(mapId, controller.signal)
      .then(setMap)
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure))
      })
    return () => controller.abort()
  }, [mapId, retry])

  const selectedService = map?.services.find(
    (service) => service.id === selectedServiceId,
  )
  const selectedDependency = map?.dependencies.find(
    (dependency) => dependency.id === selectedDependencyId,
  )

  function openDialog(value: Dialog) {
    setError('')
    setDialog(value)
  }
  function selectService(id: string) {
    setSelectedServiceId(id)
    setSelectedDependencyId(undefined)
    setReportVisible(false)
  }
  function selectDependency(id: string) {
    setSelectedDependencyId(id)
    setSelectedServiceId(undefined)
    setReportVisible(false)
  }
  function clearSelection() {
    setSelectedServiceId(undefined)
    setSelectedDependencyId(undefined)
    setReportVisible(Boolean(report))
  }

  async function handleFailure(failure: unknown) {
    setError(errorMessage(failure))
    if (failure instanceof ApiError && failure.code === 'REVISION_CONFLICT') {
      try {
        setMap(await api.getMap(mapId))
        setReport(null)
      } catch (refreshError) {
        setError(errorMessage(refreshError))
      }
    }
  }

  async function mutate(
    operation: (revision: number) => Promise<ArchitectureMap>,
    close = true,
  ) {
    if (!map || lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const updated = await operation(map.revision)
      setMap(updated)
      setReport(null)
      if (close) setDialog(null)
    } catch (failure) {
      await handleFailure(failure)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function analyze(input: AnalysisInput) {
    if (!map || lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const result = await api.runAnalysis(mapId, map.revision, input)
      setReport(result)
      selectService(input.targetServiceId)
      setReportVisible(true)
      setDialog(null)
      setParams({})
    } catch (failure) {
      await handleFailure(failure)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function deleteMap() {
    if (!map || lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      await api.deleteMap(mapId, map.revision)
      navigate('/')
    } catch (failure) {
      await handleFailure(failure)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  if (!map)
    return (
      <main className="workspace-loading">
        <Link className="text-link" to="/">
          <ArrowLeft size={16} /> All maps
        </Link>
        {error ? (
          <>
            <ErrorBanner message={error} />
            <Button
              onClick={() => {
                setError('')
                setRetry((value) => value + 1)
              }}
            >
              Retry
            </Button>
          </>
        ) : (
          <Loading>Loading workspace…</Loading>
        )}
      </main>
    )

  const serviceName = (id: string) =>
    map.services.find((service) => service.id === id)?.name ?? 'Unknown service'
  const dialogTitle: Record<Dialog, string> = {
    map: 'Edit architecture map',
    service: 'Add service',
    'edit-service': 'Edit service',
    dependency: 'Add dependency',
    analysis: 'Analyze change impact',
    'delete-map': 'Delete architecture map?',
    'delete-service': 'Delete service?',
    'delete-dependency': 'Remove dependency?',
  }
  const onMove = (id: string, position: Position) =>
    mutate(
      (revision) => api.updateService(mapId, id, revision, { position }),
      false,
    )
  const onConnect = (source: string, target: string) =>
    mutate(
      (revision) => api.createDependency(mapId, revision, source, target),
      false,
    )
  const visibleServices = map.services.filter((service) =>
    `${service.name} ${service.identifier}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  return (
    <main className="workspace">
      <div className="workspace-heading">
        <div className="workspace-title">
          <Link
            to="/"
            className="icon-button back-link"
            aria-label="Back to all maps"
          >
            <ArrowLeft size={19} />
          </Link>
          <div>
            <div className="workspace-name">
              <h1>{map.name}</h1>
              <span className="revision">Rev {map.revision}</span>
            </div>
            <p>{map.description || 'Architecture workspace'}</p>
          </div>
        </div>
        <div className="workspace-actions">
          <Button
            variant="ghost"
            title="Edit map"
            onClick={() => openDialog('map')}
            disabled={busy}
          >
            <Pencil size={16} />
            <span>Edit map</span>
          </Button>
          <Button
            variant="ghost"
            title="Delete map"
            aria-label="Delete map"
            onClick={() => openDialog('delete-map')}
            disabled={busy}
          >
            <Trash2 size={16} />
          </Button>
          <Button
            variant="primary"
            onClick={() => openDialog('analysis')}
            disabled={busy || map.services.length === 0}
          >
            <ScanLine size={17} /> Analyze change
          </Button>
        </div>
      </div>
      <div className="workspace-tabs">
        <div>
          <button
            className={!history ? 'tab active' : 'tab'}
            onClick={() => setParams({})}
          >
            <Network size={16} /> Dependency graph
          </button>
          <button
            className={history ? 'tab active' : 'tab'}
            onClick={() => setParams({ view: 'history' })}
          >
            <Clock3 size={16} /> Analysis history
          </button>
        </div>
        <span className="workspace-count">
          <Boxes size={15} />
          {map.services.length} services <span>·</span>
          <GitFork size={14} />
          {map.dependencies.length} dependencies
        </span>
      </div>
      {error && !dialog && (
        <ErrorBanner message={error} onDismiss={() => setError('')} />
      )}
      {history ? (
        <HistoryView mapId={mapId} onAnalyze={() => openDialog('analysis')} />
      ) : (
        <div className="workspace-body">
          <aside className="service-sidebar">
            <div className="panel-heading">
              <h2>
                <Boxes size={18} /> Services
              </h2>
              <span className="count">{map.services.length}</span>
            </div>
            <Button
              className="full-width"
              onClick={() => openDialog('service')}
              disabled={busy}
            >
              <Plus size={17} /> Add service
            </Button>
            <div className="search-box">
              <Search size={15} />
              <input
                aria-label="Search services"
                placeholder="Find service…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="service-list">
              {visibleServices.length === 0 ? (
                <p className="muted small">
                  {search ? 'No matching services.' : 'No services yet.'}
                </p>
              ) : (
                visibleServices.map((service) => {
                  const Icon = SERVICE_ICONS[service.type]
                  return (
                    <button
                      className={`service-list-item ${selectedService?.id === service.id ? 'active' : ''}`}
                      key={service.id}
                      onClick={() => selectService(service.id)}
                    >
                      <span className="list-icon">
                        <Icon size={17} />
                      </span>
                      <span>
                        <strong>{service.name}</strong>
                        <small>{SERVICE_LABELS[service.type]}</small>
                      </span>
                      <span
                        title={`${service.criticality} criticality`}
                        className={`critical-dot critical-${service.criticality}`}
                      />
                    </button>
                  )
                })
              )}
            </div>
            <div className="sidebar-footer">
              <Info size={15} />
              <p>Arrows point from a service to a dependency.</p>
            </div>
          </aside>
          <section className="graph-section">
            <div className="graph-toolbar">
              <div>
                <Network size={17} />
                <strong>Dependency graph</strong>
              </div>
              <div className="graph-actions">
                {report && !reportVisible && (
                  <Button onClick={() => setReportVisible(true)}>
                    <ScanLine size={15} /> View report
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={() => openDialog('dependency')}
                  disabled={busy || map.services.length < 2}
                >
                  <Plus size={16} /> Connect
                </Button>
              </div>
            </div>
            <GraphCanvas
              map={map}
              selectedService={selectedService?.id}
              selectedDependency={selectedDependency?.id}
              report={report}
              busy={busy}
              onSelectService={selectService}
              onSelectDependency={selectDependency}
              onConnect={onConnect}
              onMove={onMove}
              onClearSelection={clearSelection}
            />
            <div className="graph-legend">
              <span>
                <i className="impact-dot target" />
                Target
              </span>
              <span>
                <i className="impact-dot direct" />
                Direct impact
              </span>
              <span>
                <i className="impact-dot indirect" />
                Indirect impact
              </span>
              <span>
                <i className="impact-dot unaffected" />
                Unaffected
              </span>
            </div>
          </section>
          <aside className="inspector">
            {report && reportVisible ? (
              <>
                <div className="panel-heading">
                  <h2>
                    <ScanLine size={18} /> Analysis result
                  </h2>
                  <button
                    className="icon-button"
                    title="Clear analysis"
                    aria-label="Clear analysis"
                    onClick={() => setReport(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
                <ReportView report={report} compact />
              </>
            ) : selectedService ? (
              <>
                <div className="panel-heading">
                  <h2>Service details</h2>
                  <button
                    className="icon-button"
                    onClick={clearSelection}
                    aria-label="Clear selection"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="inspector-service">
                  <div className="inspector-icon">
                    {(() => {
                      const Icon = SERVICE_ICONS[selectedService.type]
                      return <Icon size={24} />
                    })()}
                  </div>
                  <h3>{selectedService.name}</h3>
                  <p>{selectedService.identifier}</p>
                </div>
                <dl className="properties">
                  <div>
                    <dt>Type</dt>
                    <dd>{SERVICE_LABELS[selectedService.type]}</dd>
                  </div>
                  <div>
                    <dt>Criticality</dt>
                    <dd>
                      <CriticalityBadge level={selectedService.criticality} />
                    </dd>
                  </div>
                  <div>
                    <dt>Description</dt>
                    <dd>{selectedService.description || 'No description'}</dd>
                  </div>
                </dl>
                <div className="inspector-actions">
                  <Button
                    className="full-width"
                    onClick={() => openDialog('edit-service')}
                    disabled={busy}
                  >
                    <Pencil size={16} /> Edit service
                  </Button>
                  <Button
                    className="full-width"
                    variant="primary"
                    onClick={() => openDialog('analysis')}
                    disabled={busy}
                  >
                    <ScanLine size={16} /> Analyze service
                  </Button>
                </div>
                <div className="inspector-connections">
                  <h4>Depends on</h4>
                  {map.dependencies
                    .filter(
                      (edge) => edge.sourceServiceId === selectedService.id,
                    )
                    .map((edge) => (
                      <button
                        className="connection-row"
                        key={edge.id}
                        onClick={() => selectDependency(edge.id)}
                      >
                        <ArrowRight size={14} />
                        {serviceName(edge.targetServiceId)}
                      </button>
                    ))}
                  {!map.dependencies.some(
                    (edge) => edge.sourceServiceId === selectedService.id,
                  ) && <p className="muted small">No outgoing dependencies.</p>}
                  <h4>Depended on by</h4>
                  {map.dependencies
                    .filter(
                      (edge) => edge.targetServiceId === selectedService.id,
                    )
                    .map((edge) => (
                      <button
                        className="connection-row"
                        key={edge.id}
                        onClick={() => selectDependency(edge.id)}
                      >
                        <ArrowLeft size={14} />
                        {serviceName(edge.sourceServiceId)}
                      </button>
                    ))}
                  {!map.dependencies.some(
                    (edge) => edge.targetServiceId === selectedService.id,
                  ) && <p className="muted small">No incoming dependencies.</p>}
                </div>
                <Button
                  variant="danger"
                  className="full-width"
                  onClick={() => openDialog('delete-service')}
                  disabled={busy}
                >
                  <Trash2 size={16} /> Delete service
                </Button>
              </>
            ) : selectedDependency ? (
              <>
                <div className="panel-heading">
                  <h2>Dependency details</h2>
                  <button
                    className="icon-button"
                    aria-label="Clear selection"
                    onClick={clearSelection}
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="connection-details">
                  <strong>
                    {serviceName(selectedDependency.sourceServiceId)}
                  </strong>
                  <span>
                    <ArrowRight size={17} /> depends on
                  </span>
                  <strong>
                    {serviceName(selectedDependency.targetServiceId)}
                  </strong>
                </div>
                <Button
                  variant="danger"
                  className="full-width"
                  onClick={() => openDialog('delete-dependency')}
                  disabled={busy}
                >
                  <Trash2 size={16} /> Remove dependency
                </Button>
              </>
            ) : (
              <>
                <div className="panel-heading">
                  <h2>Inspector</h2>
                </div>
                <div className="inspector-empty">
                  <Network size={34} />
                  <h3>Select a service or connection</h3>
                  <p>
                    View properties, edit dependencies, or run an impact
                    analysis.
                  </p>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
      {dialog && (
        <Modal
          title={dialogTitle[dialog]}
          busy={busy}
          onClose={() => setDialog(null)}
        >
          {error && <ErrorBanner message={error} />}{' '}
          {dialog === 'map' && (
            <MapForm
              initial={map}
              busy={busy}
              onSubmit={(input: MapInput) =>
                mutate((revision) => api.updateMap(mapId, revision, input))
              }
              onCancel={() => setDialog(null)}
            />
          )}{' '}
          {dialog === 'service' && (
            <ServiceForm
              busy={busy}
              onSubmit={(input: ServiceInput) =>
                mutate((revision) => api.createService(mapId, revision, input))
              }
              onCancel={() => setDialog(null)}
            />
          )}{' '}
          {dialog === 'edit-service' && selectedService && (
            <ServiceForm
              initial={selectedService}
              busy={busy}
              onSubmit={(input) =>
                mutate((revision) =>
                  api.updateService(mapId, selectedService.id, revision, input),
                )
              }
              onCancel={() => setDialog(null)}
            />
          )}{' '}
          {dialog === 'dependency' && (
            <DependencyForm
              services={map.services}
              selectedId={selectedService?.id}
              busy={busy}
              onSubmit={(source, target) =>
                mutate((revision) =>
                  api.createDependency(mapId, revision, source, target),
                )
              }
              onCancel={() => setDialog(null)}
            />
          )}{' '}
          {dialog === 'analysis' && (
            <AnalysisForm
              services={map.services}
              selectedId={selectedService?.id}
              busy={busy}
              onSubmit={analyze}
              onCancel={() => setDialog(null)}
            />
          )}{' '}
          {dialog.startsWith('delete-') && (
            <div className="form">
              <p>
                {dialog === 'delete-map'
                  ? `Delete ${map.name} and its graph? Saved analysis reports are retained.`
                  : dialog === 'delete-service'
                    ? `Remove ${selectedService?.name ?? 'this service'} and all its dependencies?`
                    : 'Remove this dependency from the graph?'}
              </p>
              <div className="form-actions">
                <Button disabled={busy} onClick={() => setDialog(null)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    if (dialog === 'delete-map') void deleteMap()
                    else if (dialog === 'delete-service' && selectedService)
                      void mutate((revision) =>
                        api.deleteService(mapId, selectedService.id, revision),
                      )
                    else if (selectedDependency)
                      void mutate((revision) =>
                        api.deleteDependency(
                          mapId,
                          selectedDependency.id,
                          revision,
                        ),
                      )
                  }}
                >
                  <Trash2 size={16} />
                  {busy ? 'Deleting…' : 'Delete'}
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </main>
  )
}

export function Workspace() {
  const { mapId } = useParams()
  return mapId ? (
    <MapWorkspace key={mapId} mapId={mapId} />
  ) : (
    <main className="workspace-loading">
      Map not found. <Link to="/">Return to maps</Link>
    </main>
  )
}
