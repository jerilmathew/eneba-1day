// Base URL of the PHP API. Empty in development (Vite proxies /api to
// localhost:8080); on Vercel, VITE_API_URL is the Render URL.
const API_URL = import.meta.env.VITE_API_URL ?? ''

export const TOKEN_KEY = 'token'

// Answers to public GET requests (store, products, homepage, search) are kept
// in memory for this visit. Pages show the remembered answer at once (e.g.
// when going Back) and then refresh it in the background, so nothing flashes.
const cache = new Map<string, unknown>()
const CACHEABLE = /^\/api\/(products|home|search)/

/** The last answer for a public GET path, if one was loaded this visit. */
export function cached<T>(path: string): T | undefined {
  return cache.get(path) as T | undefined
}

/** An API error, with the HTTP status (e.g. 401 means "sign in again"). */
export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/**
 * Calls the API and returns the JSON body; throws an ApiError with the API's
 * message on failure. Sends the login token, if there is one.
 */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)
  const response = await fetch(API_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(body?.error ?? `Request failed (${response.status})`, response.status)
  }
  if ((options.method ?? 'GET') === 'GET' && CACHEABLE.test(path)) cache.set(path, body)
  return body as T
}

/** Shorthand for a POST with a JSON body. */
export function post<T>(path: string, data: unknown): Promise<T> {
  return api<T>(path, { method: 'POST', body: JSON.stringify(data) })
}
