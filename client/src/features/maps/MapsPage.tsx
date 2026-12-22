import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  Boxes,
  GitFork,
  Network,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { MapInput, MapSummary } from '../../api/types'
import { MapForm } from '../../components/forms'
import { Button, ErrorBanner, Loading, Modal } from '../../components/ui'

export function MapsPage() {
  const navigate = useNavigate()
  const [maps, setMaps] = useState<MapSummary[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api
      .listMaps(controller.signal)
      .then(setMaps)
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure))
      })
    return () => controller.abort()
  }, [retry])

  async function createMap(input: MapInput) {
    setBusy(true)
    setError('')
    try {
      const map = await api.createMap(input)
      navigate(`/maps/${map.id}`)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  async function createDemoMap() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const map = await api.createDemoMap()
      navigate(`/maps/${map.id}`)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  const filtered =
    maps?.filter((map) =>
      `${map.name} ${map.description}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? []
  return (
    <main className="maps-page">
      <div className="page-intro">
        <div>
          <div className="eyebrow">
            <Network size={15} /> Workspace
          </div>
          <h1>Architecture maps</h1>
          <p>
            Map your services, understand dependencies, and assess the impact of
            changes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={createDemoMap} disabled={busy}>
            <Sparkles size={17} />{' '}
            {busy && !createOpen ? 'Loading demo…' : 'Load demo'}
          </Button>
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => {
              setError('')
              setCreateOpen(true)
            }}
          >
            <Plus size={18} /> New map
          </Button>
        </div>
      </div>
      {error && !createOpen && (
        <ErrorBanner message={error} onDismiss={() => setError('')} />
      )}
      <section className="map-section">
        <div className="section-heading">
          <h2>
            All maps <span className="count">{maps?.length ?? 0}</span>
          </h2>
          <div className="search-box">
            <Search size={16} />
            <input
              aria-label="Search maps"
              placeholder="Search maps…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
        {maps === null ? (
          error ? (
            <div className="empty-state">
              <p>Unable to load architecture maps.</p>
              <Button
                onClick={() => {
                  setError('')
                  setRetry((value) => value + 1)
                }}
              >
                Retry
              </Button>
            </div>
          ) : (
            <Loading>Loading your maps…</Loading>
          )
        ) : filtered.length === 0 ? (
          <div className="empty-state map-empty">
            <div className="empty-icon">
              <Network size={32} />
            </div>
            <h3>
              {search
                ? 'No matching maps'
                : 'Create your first architecture map'}
            </h3>
            <p>
              {search
                ? 'Try a different search term.'
                : 'Start with your application’s services, then connect them to visualize how a change can propagate.'}
            </p>
            {!search && (
              <Button variant="primary" onClick={() => setCreateOpen(true)}>
                <Plus size={17} /> Create architecture map
              </Button>
            )}
          </div>
        ) : (
          <div className="map-grid">
            {filtered.map((map) => (
              <Link className="map-card" key={map.id} to={`/maps/${map.id}`}>
                <div className="map-card-top">
                  <div className="map-icon">
                    <Network size={23} />
                  </div>
                  <ArrowUpRight size={19} className="muted" />
                </div>
                <h3>{map.name}</h3>
                <p>{map.description || 'No description'}</p>
                <div className="map-stats">
                  <span>
                    <Boxes size={15} />
                    {map.serviceCount} services
                  </span>
                  <span>
                    <GitFork size={15} />
                    {map.dependencyCount} dependencies
                  </span>
                </div>
                <div className="map-card-footer">
                  <span>Revision {map.revision}</span>
                  <time dateTime={map.updatedAt}>
                    Updated{' '}
                    {new Date(map.updatedAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </time>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
      {createOpen && (
        <Modal
          title="New architecture map"
          busy={busy}
          onClose={() => setCreateOpen(false)}
        >
          {error && <ErrorBanner message={error} />}
          <MapForm
            busy={busy}
            onSubmit={createMap}
            onCancel={() => setCreateOpen(false)}
          />
        </Modal>
      )}
    </main>
  )
}
