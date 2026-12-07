import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api'

type Health = { status: string; database: string }

// Temporary homepage: the health check from hour 1 and a link to the store.
// Replaced by backend-defined blocks in hour 5.
export default function HomePage() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<Health>('/api/health').then(setHealth).catch((e: Error) => setError(e.message))
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Game keys, cheaper.</h1>
      <p className="mt-3 text-white/70">
        {error
          ? `API error: ${error}`
          : health
            ? `API: ${health.status} · database: ${health.database}`
            : 'Waking up the API… the first request can take about 30 seconds.'}
      </p>
      <Link to="/store" className="mt-6 inline-block rounded bg-[#FFC700] px-5 py-2.5 font-bold text-black hover:brightness-110">
        Browse the store
      </Link>
    </div>
  )
}
