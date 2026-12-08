import { Link, useNavigate } from 'react-router'
import { useAuth } from '../lib/auth'
import { formatPrice } from '../lib/format'
import type { OrderSummary } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useWishlist } from '../lib/wishlist'
import Cover from '../components/Cover'
import ProductCard from '../components/ProductCard'
import StatusBadge from '../components/StatusBadge'
import RecentRow from '../components/home/RecentRow'

type Account = {
  user: { id: number; email: string; name: string; member_since: string }
  stats: { orders: number; paid_orders: number; keys: number; spent_cents: number; saved_cents: number }
}

// Account (signed-in only): profile, purchase stats from GET /api/account,
// the latest orders, the wishlist and recently viewed games.
export default function AccountPage() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const { data: account } = useApi<Account>('/api/account')
  const { data: orders } = useApi<OrderSummary[]>('/api/orders')
  const wishlist = useWishlist()

  if (!account) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
        <div className="skeleton h-40 rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}</div>
      </div>
    )
  }

  const { user, stats } = account
  const since = new Date(user.member_since).toLocaleDateString('en-IE', { month: 'long', year: 'numeric' })

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      {/* Profile banner */}
      <section className="relative animate-fade-up overflow-hidden rounded-3xl bg-gradient-to-br from-violet/60 via-[#3a1a7a] to-pink/50 p-6 ring-1 ring-white/10 sm:p-8">
        <span aria-hidden="true" className="absolute -top-20 -right-16 size-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-accent to-orange-500 text-4xl font-black text-black shadow-xl shadow-black/30">
            {user.name[0]?.toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-[0.2em] text-white/60 uppercase">Your account</p>
            <h1 className="mt-1 truncate text-3xl font-black tracking-tight md:text-4xl">{user.name}</h1>
            <p className="mt-1 text-sm text-white/70">{user.email} · member since {since}</p>
          </div>
          <button type="button" onClick={() => { signOut(); navigate('/') }}
            className="rounded-full bg-black/25 px-4 py-2 text-sm font-bold ring-1 ring-white/20 backdrop-blur transition hover:bg-black/40">
            Sign out
          </button>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Keys owned" value={String(stats.keys)} hint="across paid orders" icon="key" index={0} />
        <Stat label="Orders" value={String(stats.paid_orders)} hint={stats.orders > stats.paid_orders ? `${stats.orders - stats.paid_orders} unpaid or failed` : 'all paid'} icon="bag" index={1} />
        <Stat label="Spent" value={formatPrice(stats.spent_cents)} hint="on keys so far" icon="card" index={2} />
        <Stat label="Saved" value={formatPrice(stats.saved_cents)} hint="with discounts" icon="tag" index={3} accent />
      </section>

      {/* Latest orders */}
      <section>
        <SectionTitle title="Latest orders" link={orders && orders.length > 0 ? { to: '/orders', label: 'All orders →' } : undefined} />
        {!orders ? (
          <div className="skeleton h-24 rounded-3xl" />
        ) : orders.length === 0 ? (
          <Empty text="No orders yet. Your keys will show up here after checkout." cta={{ to: '/store', label: 'Find a game' }} />
        ) : (
          <ul className="grid gap-3 md:grid-cols-3">
            {orders.slice(0, 3).map((order) => (
              <li key={order.id}>
                <Link to={`/orders/${order.id}`} className="group flex items-center gap-3 rounded-3xl bg-panel/70 p-3 ring-1 ring-white/5 transition hover:-translate-y-0.5 hover:ring-white/15">
                  <Cover slug={order.first_slug} title={order.first_title} coverUrl={order.first_cover_url} className="aspect-[3/4] w-12 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold transition group-hover:text-accent">{order.first_title}{order.line_count > 1 ? ` +${order.line_count - 1}` : ''}</p>
                    <p className="text-xs text-white/45">#{order.id} · {formatPrice(order.total_cents)}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Wishlist preview */}
      <section>
        <SectionTitle title="Wishlist" link={wishlist.items.length > 0 ? { to: '/wishlist', label: `See all ${wishlist.items.length} →` } : undefined} />
        {wishlist.items.length === 0 ? (
          <Empty text="Tap the heart on any game to save it here." cta={{ to: '/store', label: 'Browse the store' }} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {wishlist.items.slice(0, 5).map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
          </div>
        )}
      </section>

      <RecentRow />
    </div>
  )
}

const ICONS: Record<string, React.ReactNode> = {
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M15 8l2 2" /></>,
  bag: <><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  card: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h3" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.3" /></>,
}

function Stat({ label, value, hint, icon, index, accent = false }: { label: string; value: string; hint: string; icon: string; index: number; accent?: boolean }) {
  return (
    <div style={{ animationDelay: `${index * 70}ms` }}
      className={`animate-fade-up rounded-3xl p-5 ring-1 backdrop-blur ${accent ? 'bg-emerald-400/10 ring-emerald-400/25' : 'bg-panel/60 ring-white/5'}`}>
      <span className={`grid size-10 place-items-center rounded-2xl ${accent ? 'bg-emerald-400/20 text-emerald-300' : 'bg-white/5 text-accent'}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[icon]}</svg>
      </span>
      <p className="mt-4 text-xs font-semibold text-white/50">{label}</p>
      <p className={`mt-0.5 text-3xl font-black tracking-tight tabular-nums ${accent ? 'text-emerald-300' : ''}`}>{value}</p>
      <p className="mt-0.5 text-xs text-white/40">{hint}</p>
    </div>
  )
}

function SectionTitle({ title, link }: { title: string; link?: { to: string; label: string } }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight">
        <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-accent to-pink" />
        {title}
      </h2>
      {link && <Link to={link.to} className="text-sm font-semibold text-white/50 transition hover:text-white">{link.label}</Link>}
    </div>
  )
}

function Empty({ text, cta }: { text: string; cta: { to: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-panel/50 p-5 text-sm text-white/60 ring-1 ring-white/5">
      {text}
      <Link to={cta.to} className="rounded-full bg-white/10 px-4 py-2 font-bold text-white transition hover:bg-accent hover:text-black">{cta.label}</Link>
    </div>
  )
}
