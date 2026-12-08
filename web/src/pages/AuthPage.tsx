import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../lib/auth'

// Sign-in and register share this page. After success you go back to the page
// that sent you here (?next=...), e.g. checkout.
export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Only follow local paths, so ?next= can't send people to another site.
  const nextParam = searchParams.get('next') ?? '/'
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/'
  const register = mode === 'register'

  if (auth.user) return <Navigate to={next} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    setBusy(true)
    setError(null)
    try {
      if (register) await auth.register(String(form.get('name')), email, password)
      else await auth.signIn(email, password)
      navigate(next, { replace: true })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const switchTo = `${register ? '/login' : '/register'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
      <div className="hidden animate-fade-up md:block">
        <p className="text-sm font-bold tracking-widest text-accent uppercase">keymarket</p>
        <h1 className="mt-3 text-5xl leading-[1.05] font-black tracking-tight">
          {register ? 'Your keys, one account.' : 'Welcome back.'}
        </h1>
        <p className="mt-4 max-w-sm text-lg text-white/60">
          {register
            ? 'Create an account to check out and keep every key you buy in your order history.'
            : 'Sign in to check out and see the keys you bought.'}
        </p>
        <ul className="mt-8 space-y-3 text-white/70">
          <li>⚡ Keys delivered instantly</li>
          <li>🧾 Every order and key saved</li>
          <li>🔒 Password stored only as a hash</li>
        </ul>
      </div>

      <form onSubmit={submit} className="animate-fade-up space-y-4 rounded-3xl bg-panel/80 p-6 shadow-2xl shadow-violet/20 ring-1 ring-white/10 backdrop-blur-xl [animation-delay:100ms] sm:p-8">
        <h2 className="text-2xl font-black">{register ? 'Create account' : 'Sign in'}</h2>
        {searchParams.get('next') && (
          <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent ring-1 ring-accent/30">
            {register ? 'Create an account' : 'Sign in'} to continue.
          </p>
        )}
        {register && <Field label="Name" name="name" autoComplete="name" />}
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'}
          minLength={register ? 8 : undefined} hint={register ? 'At least 8 characters' : undefined} />
        {error && <p role="alert" className="rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-200 ring-1 ring-red-500/30">{error}</p>}
        <button disabled={busy}
          className="w-full rounded-2xl bg-accent py-3.5 font-black text-black shadow-lg shadow-accent/25 transition hover:shadow-accent/50 active:scale-[0.98] disabled:opacity-60">
          {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
        </button>
        <p className="text-center text-sm text-white/60">
          {register ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={switchTo} className="font-bold text-accent hover:opacity-80">{register ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  )
}

type FieldProps = { label: string; name: string; type?: string; autoComplete?: string; minLength?: number; hint?: string }

function Field({ label, name, type = 'text', autoComplete, minLength, hint }: FieldProps) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-white/80">{label}</span>
      <input name={name} type={type} required autoComplete={autoComplete} minLength={minLength}
        className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-white transition focus:border-accent/60 focus:bg-white/10 focus:shadow-[0_0_0_4px_rgb(255_199_0_/_0.12)] focus:outline-none" />
      {hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
    </label>
  )
}
