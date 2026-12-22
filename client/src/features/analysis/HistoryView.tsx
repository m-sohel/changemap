import { useEffect, useState } from 'react'
import { Clock3, FileSearch, ScanLine } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import { formatLabel, type AnalysisReport } from '../../api/types'
import { Button, ErrorBanner, Loading } from '../../components/ui'
import { ReportView } from './ReportView'
import { RiskBadge } from './RiskBadge'

export function HistoryView({
  mapId,
  onAnalyze,
}: {
  mapId: string
  onAnalyze: () => void
}) {
  const [items, setItems] = useState<AnalysisReport[] | null>(null)
  const [selected, setSelected] = useState<AnalysisReport | null>(null)
  const [total, setTotal] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api
      .history(mapId, 0, controller.signal)
      .then((page) => {
        setItems(page.items)
        setTotal(page.total)
        setSelected(page.items[0] ?? null)
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure))
      })
    return () => controller.abort()
  }, [mapId, retry])
  async function loadMore() {
    setBusy(true)
    setError('')
    try {
      const page = await api.history(mapId, items?.length ?? 0)
      setItems((previous) => [...(previous ?? []), ...page.items])
      setTotal(page.total)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="history-layout">
      <aside className="history-list">
        <div className="panel-heading">
          <h2>
            <Clock3 size={18} /> Analysis history
          </h2>
          <span className="count">{total}</span>
        </div>
        {error && (
          <ErrorBanner message={error} onDismiss={() => setError('')} />
        )}
        {items === null ? (
          error ? (
            <Button
              onClick={() => {
                setError('')
                setRetry((value) => value + 1)
              }}
            >
              Retry
            </Button>
          ) : (
            <Loading />
          )
        ) : items.length === 0 ? (
          <div className="history-empty">
            <FileSearch size={32} />
            <strong>No analyses yet</strong>
            <p className="muted small">
              Run an impact analysis to create a historical report.
            </p>
            <Button variant="primary" onClick={onAnalyze}>
              <ScanLine size={16} /> Run analysis
            </Button>
          </div>
        ) : (
          <>
            <div className="history-items">
              {items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`history-item ${selected?.id === item.id ? 'active' : ''}`}
                  onClick={() => setSelected(item)}
                >
                  <div>
                    <strong>{item.targetService.name}</strong>
                    <RiskBadge level={item.riskLevel} />
                  </div>
                  <span>
                    {formatLabel(item.changeType)} · Rev {item.mapRevision}
                  </span>
                  <time dateTime={item.createdAt}>
                    {new Date(item.createdAt).toLocaleString()}
                  </time>
                  <span>
                    {item.directlyAffected.length +
                      item.indirectlyAffected.length}{' '}
                    affected services
                  </span>
                </button>
              ))}
            </div>
            {items.length < total && (
              <Button disabled={busy} onClick={loadMore}>
                {busy ? 'Loading…' : 'Load more'}
              </Button>
            )}
          </>
        )}
      </aside>
      <section className="history-detail">
        {selected ? (
          <ReportView report={selected} />
        ) : (
          <div className="empty-state">
            <FileSearch size={38} />
            <h3>View a saved report</h3>
            <p>Select an analysis from the history to inspect its findings.</p>
          </div>
        )}
      </section>
    </div>
  )
}
