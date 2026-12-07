import { useEffect, useState } from 'react'
import { api } from './api'

type Health = { status: string; database: string }

// Hour 1 page: proves the deployed frontend can reach the deployed API and
// that the API can reach the database. Replaced by the real routes next.
export default function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<Health>('/api/health').then(setHealth).catch((e: Error) => setError(e.message))
  }, [])

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl font-bold">Hello from Eneba Marketplace</h1>
      <p className="mt-4 text-white/70">
        {error
          ? `API error: ${error}`
          : health
            ? `API: ${health.status} · database: ${health.database}`
            : 'Waking up the API… the first request can take about 30 seconds.'}
      </p>
    </main>
  )
}
