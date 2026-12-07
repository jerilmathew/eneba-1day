// Base URL of the PHP API. Empty in development (Vite proxies /api to
// localhost:8080); on Vercel, VITE_API_URL is the Render URL.
const API_URL = import.meta.env.VITE_API_URL ?? ''

/** Calls the API and returns the JSON body; throws the API's error message on failure. */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(API_URL + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.error ?? `Request failed (${response.status})`)
  }
  return body as T
}
