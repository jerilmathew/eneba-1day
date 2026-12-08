import { useState } from 'react'
import { Link } from 'react-router'
import { formatPrice } from '../lib/format'
import type { OrderStatus, OrderSummary } from '../lib/types'
import { useApi } from '../lib/useApi'
import StatusBadge from '../components/StatusBadge'

type Tab = 'all' | OrderStatus
const TABS: [Tab, string][] = [['all', 'All'], ['paid', 'Paid'], ['failed', 'Failed'], ['pending', 'Pending']]

// Order history (signed-in only), newest first, with tabs by status. Each card
// shows a small stack of the order's covers and opens the order with its keys.
export default function OrdersPage() {
  const { data: orders, error } = useApi<OrderSummary[]>('/api/orders')
  const [tab, setTab] = useState<Tab>('all')

  const count = (t: Tab) => (orders ?? []).filter((o) => t === 'all' || o.status === t).length
  const shown = (orders ?? []).filter((o) => tab === 'all' || o.status === tab)
  const paid = (orders ?? []).filter((o) => o.status === 'paid')
  const keys = paid.reduce((sum, o) => sum + Number(o.key_count), 0)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-accent uppercase">Your purchases</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight md:text-4xl">My orders</h1>
          {orders && orders.length > 0 && (
            <p className="mt-1 text-sm text-white/50">{paid.length} paid {paid.length === 1 ? 'order' : 'orders'} · {keys} {keys === 1 ? 'key' : 'keys'}</p>
          )}
        </div>
        <Link to="/account" className="text-sm font-semibold text-white/50 transition hover:text-white">Account →</Link>
      </div>

      {orders && orders.length > 0 && (
        <div role="tablist" aria-label="Filter orders" className="no-scrollbar mt-6 flex gap-1 overflow-x-auto rounded-full bg-white/[0.04] p-1 ring-1 ring-white/10 sm:w-fit">
          {TABS.filter(([t]) => t === 'all' || count(t) > 0).map(([t, label]) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold whitespace-nowrap transition ${
                tab === t ? 'bg-white text-black shadow' : 'text-white/60 hover:text-white'
              }`}>
              {label}
              <span className={`rounded-full px-1.5 text-[11px] ${tab === t ? 'bg-black/10' : 'bg-white/10'}`}>{count(t)}</span>
            </button>
          ))}
        </div>
      )}

      {error ? (
        <p className="mt-6 rounded-2xl bg-red-500/15 p-4 text-red-200 ring-1 ring-red-500/30">{error}</p>
      ) : !orders ? (
        <div className="mt-6 space-y-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}</div>
      ) : orders.length === 0 ? (
        <div className="mx-auto max-w-md animate-fade-up py-16 text-center">
          <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-violet/50 to-pink/40 ring-1 ring-white/15">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
          </div>
          <h2 className="mt-6 text-2xl font-black">No orders yet</h2>
          <p className="mt-2 text-white/60">Your keys will be waiting here after checkout.</p>
          <Link to="/store" className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-black text-black shadow-lg shadow-accent/25">
            Find a game <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : (
        <ul key={tab} className="mt-6 space-y-3">
          {shown.map((order, i) => <OrderCard key={order.id} order={order} index={i} />)}
        </ul>
      )}
    </div>
  )
}

function OrderCard({ order, index }: { order: OrderSummary; index: number }) {
  const date = new Date(order.created_at)
  const paid = order.status === 'paid'
  const covers = order.covers?.length ? order.covers : [order.first_cover_url]

  return (
    <li style={{ animationDelay: `${index * 50}ms` }} className="animate-fade-up">
      <Link to={`/orders/${order.id}`}
        className={`group flex flex-wrap items-center gap-4 rounded-3xl p-4 ring-1 backdrop-blur transition duration-300 hover:-translate-y-0.5 sm:flex-nowrap sm:p-5 ${
          paid ? 'bg-panel/70 ring-white/5 hover:ring-white/20' : 'bg-panel/40 ring-white/5 hover:ring-white/15'
        }`}>
        {/* Up to three covers, stacked. */}
        <div className="relative h-20 w-24 shrink-0">
          {covers.map((cover, c) => (
            <img key={c} src={cover ?? ''} alt="" loading="lazy"
              className={`absolute top-0 aspect-[3/4] h-20 rounded-xl object-cover shadow-lg shadow-black/40 ring-1 ring-white/15 transition-transform duration-300 ${paid ? '' : 'grayscale-[60%]'}`}
              style={{ left: `${c * 14}px`, zIndex: 3 - c, rotate: `${c * 5}deg` }} />
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-bold transition group-hover:text-accent">
            {order.first_title}
            {order.line_count > 1 && <span className="font-medium text-white/50"> + {order.line_count - 1} more</span>}
          </p>
          <p className="mt-1 text-xs text-white/45">
            Order #{order.id} · {date.toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' })} at {date.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/60 ring-1 ring-white/10">
              {order.key_count} {Number(order.key_count) === 1 ? 'key' : 'keys'}{paid ? '' : ' · not delivered'}
            </span>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:flex-col sm:items-end">
          <p className="text-2xl font-black tracking-tight tabular-nums">{formatPrice(order.total_cents)}</p>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-black transition ${
            paid ? 'bg-accent text-black shadow-lg shadow-accent/20 group-hover:shadow-accent/50' : 'bg-white/10 text-white group-hover:bg-white/20'
          }`}>
            {paid ? 'View keys' : 'Details'} <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </Link>
    </li>
  )
}
