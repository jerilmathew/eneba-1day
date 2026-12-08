import { useEffect, useState } from 'react'
import { api, cached } from './api'

type State<T> = { path: string; data: T | null; error: string | null }

/**
 * Loads one API path. Returns data and error (both null while loading).
 * A response for a path that is no longer current is ignored. If the path was
 * loaded before this visit (lib/api.ts cache), that answer shows at once while
 * a fresh one loads.
 */
export function useApi<T>(path: string): { data: T | null; error: string | null; loading: boolean } {
  const [state, setState] = useState<State<T> | null>(() => {
    const remembered = cached<T>(path)
    return remembered === undefined ? null : { path, data: remembered, error: null }
  })

  useEffect(() => {
    let cancelled = false
    api<T>(path)
      .then((data) => !cancelled && setState({ path, data, error: null }))
      .catch((e: Error) => !cancelled && setState({ path, data: null, error: e.message }))
    return () => {
      cancelled = true
    }
  }, [path])

  const remembered = cached<T>(path)
  const current = state?.path === path ? state : remembered === undefined ? null : { path, data: remembered, error: null }
  return { data: current?.data ?? null, error: current?.error ?? null, loading: current === null }
}
