import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { formatPrice } from '../lib/format'
import type { Order } from '../lib/types'
import { useApi } from '../lib/useApi'
import Cover from '../components/Cover'
import StatusBadge from '../components/StatusBadge'
import Steps from '../components/checkout/Steps'

// One order: its status and, once paid, the keys, each with a Copy button.
// Right after paying it opens with a short celebration.
export default function OrderPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const justPaid = (location.state as { justPaid?: boolean } | null)?.justPaid === true
  const { data: order, error } = useApi<Order>(`/api/orders/${encodeURIComponent(id)}`)

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-black">{error}</h1>
        <Link to="/orders" className="mt-6 inline-block font-bold text-accent">← My orders</Link>
      </div>
    )
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10">
        <div className="skeleton h-28 rounded-3xl" />
        <div className="skeleton h-40 rounded-3xl" />
      </div>
    )
  }

  const paid = order.status === 'paid'

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {justPaid && paid ? <Steps current={2} /> : <Link to="/orders" className="text-sm text-white/50 transition hover:text-white">← My orders</Link>}

      <div className={`relative mt-4 overflow-hidden rounded-3xl p-6 ring-1 sm:p-8 ${paid ? 'bg-emerald-500/10 ring-emerald-400/30' : 'bg-panel/70 ring-white/10'}`}>
        {justPaid && paid && <Confetti />}
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-white/50">Order #{order.id} · {new Date(order.created_at).toLocaleString('en-IE', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">
              {paid ? (justPaid ? 'Payment successful 🎉' : 'Your keys') : order.status === 'failed' ? 'Payment failed' : 'Waiting for payment'}
            </h1>
            {paid && <p className="mt-1 text-white/60">Activate each key on its platform. They're saved here whenever you need them.</p>}
            {order.status === 'failed' && <p className="mt-1 text-white/60">No money was taken and no keys were reserved. You can try again from your cart.</p>}
          </div>
          <div className="text-right">
            <StatusBadge status={order.status} />
            <p className="mt-2 text-2xl font-black">{formatPrice(order.total_cents)}</p>
          </div>
        </div>
      </div>

      <ul className="mt-6 space-y-4">
        {order.items.map((item, i) => (
          <li key={item.id} style={{ animationDelay: `${i * 80}ms` }} className="animate-fade-up rounded-3xl bg-panel/70 p-4 ring-1 ring-white/5 backdrop-blur sm:p-5">
            <div className="flex items-center gap-4">
              <Link to={`/product/${item.slug}`} className="w-14 shrink-0">
                <Cover slug={item.slug} title={item.title} coverUrl={item.cover_url} className="aspect-[3/4] w-full rounded-xl" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/product/${item.slug}`} className="font-bold transition hover:text-accent">{item.title}</Link>
                <p className="text-xs text-white/50">{item.platform} · {item.region} · sold by {item.seller}</p>
              </div>
              <p className="text-right text-sm text-white/60">{item.quantity} × {formatPrice(item.unit_price_cents)}</p>
            </div>
            {item.keys.length > 0 && (
              <div className="mt-4 space-y-2">
                {item.keys.map((key, k) => <KeyRow key={key} code={key} delay={i * 80 + k * 120} />)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function KeyRow({ code, delay }: { code: string; delay: number }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div style={{ animationDelay: `${delay}ms` }}
      className="flex animate-fade-up items-center gap-3 rounded-2xl bg-black/30 p-2 pl-4 ring-1 ring-white/10">
      <span aria-hidden="true">🔑</span>
      <code className="flex-1 font-mono text-sm tracking-widest text-accent sm:text-base">{code}</code>
      <button type="button" onClick={copy}
        className={`rounded-xl px-4 py-2 text-sm font-bold transition active:scale-95 ${copied ? 'bg-emerald-400 text-black' : 'bg-white/10 hover:bg-white/20'}`}>
        {copied ? 'Copied ✓' : 'Copy'}
      </button>
    </div>
  )
}

/** Coloured pieces falling once across the success banner (pure CSS). */
function Confetti() {
  const colors = ['#ffc700', '#e2337f', '#8a2be2', '#34d399', '#60a5fa']
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} className="absolute top-0 h-2.5 w-1.5 animate-[confetti_1.6s_ease-in_forwards] rounded-sm"
          style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 7) * 90}ms`, rotate: `${i * 47}deg` }} />
      ))}
    </div>
  )
}
