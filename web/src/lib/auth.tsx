import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { api, ApiError, post, TOKEN_KEY } from './api'

export type User = { id: number; email: string; name: string }
type AuthResult = { token: string; user: User }

type Auth = {
  user: User | null
  signIn: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  signOut: () => void
}

const USER_KEY = 'user'
const AuthContext = createContext<Auth | null>(null)

// The login token and user are kept in localStorage, so a reload keeps you
// signed in. Simple, but any script on the page could read the token; an
// httpOnly cookie would avoid that (noted in the README).
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) ? JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') : null
    } catch {
      return null
    }
  })

  function save(result: AuthResult) {
    localStorage.setItem(TOKEN_KEY, result.token)
    localStorage.setItem(USER_KEY, JSON.stringify(result.user))
    setUser(result.user)
  }

  function signOut() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }

  // On start, check the saved token is still valid (it expires after 7 days).
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    api<User>('/api/auth/me')
      .then((fresh) => {
        localStorage.setItem(USER_KEY, JSON.stringify(fresh))
        setUser(fresh)
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) signOut()
      })
  }, [])

  const auth: Auth = {
    user,
    signIn: async (email, password) => save(await post<AuthResult>('/api/auth/login', { email, password })),
    register: async (name, email, password) => save(await post<AuthResult>('/api/auth/register', { name, email, password })),
    signOut,
  }

  return <AuthContext value={auth}>{children}</AuthContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}

/**
 * Wraps pages that need an account. Without one it sends you to
 * /login?next=<this page>, and sign-in brings you back here.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return children
}
