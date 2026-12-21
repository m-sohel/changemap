import { useEffect, useState } from 'react'
type Health = { healthy: boolean; database: string }
export default function App() {
  const [health, setHealth] = useState<Health | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/health', { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json()
        if (!controller.signal.aborted)
          setHealth({ healthy: response.ok, database: body.database })
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setHealth({ healthy: false, database: 'unavailable' })
      })
    return () => controller.abort()
  }, [])
  return (
    <main className="mx-auto max-w-3xl px-8 py-16">
      <p className="text-sm font-medium text-blue-400">ChangeMap</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">
        Development workspace
      </h1>
      <p className="mt-3 text-slate-400">
        Service dependency and change impact analyzer
      </p>
      <section
        className="mt-10 rounded-xl border border-slate-700 bg-slate-900 p-6"
        aria-live="polite"
      >
        <h2 className="text-lg font-medium">System status</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt>API</dt>
            <dd>
              {health === null
                ? 'Checking…'
                : health.healthy
                  ? 'Healthy'
                  : 'Unavailable'}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt>MongoDB</dt>
            <dd>{health?.database ?? 'Checking…'}</dd>
          </div>
        </dl>
      </section>
    </main>
  )
}
