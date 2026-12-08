import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { useCart, type CartItem } from '../lib/cart'
import { formatPrice } from '../lib/format'
import type { ProductSummary } from '../lib/types'
import { useApi } from '../lib/useApi'
import Cover from '../components/Cover'
import ProductCard from '../components/ProductCard'
import Steps from '../components/checkout/Steps'
import SellerAvatar from '../components/product/SellerAvatar'

// The cart: one line per seller offer, with quantity, savings and the total.
// Anyone can fill it; Checkout needs an account (the checkout route redirects
// to sign-in and back). Removing a line can be undone for 5 seconds.
export default function CartPage() {
  const cart = useCart()
  const { user } = useAuth()
  const [removed, setRemoved] = useState<CartItem | null>(null)

  // The Undo bar disappears after 5 seconds.
  useEffect(() => {
    if (!removed) return
    const timer = setTimeout(() => setRemoved(null), 5000)
    return () => clearTimeout(timer)
  }, [removed])

  function remove(item: CartItem) {
    cart.remove(item.offer_id)
    setRemoved(item)
  }

  const savingsCents = cart.items.reduce(
    (sum, i) => sum + (i.old_price_cents ? (i.old_price_cents - i.unit_price_cents) * i.quantity : 0), 0)

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <UndoBar removed={removed} onUndo={() => { if (removed) cart.restore(removed); setRemoved(null) }} />
        <div className="mx-auto max-w-md animate-fade-up py-10 text-center">
          <div className="relative mx-auto grid size-24 place-items-center">
            <span aria-hidden="true" className="absolute inset-0 animate-pulse rounded-full bg-violet/30 blur-2xl" />
            <span className="relative grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-violet/50 to-pink/40 ring-1 ring-white/15">
              <CartIcon className="size-9" />
            </span>
          </div>
          <h1 className="mt-6 text-3xl font-black tracking-tight">Your cart is empty</h1>
          <p className="mt-2 text-white/60">Find a game, compare the sellers and add the best offer.</p>
          <Link to="/store" className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-black text-black shadow-lg shadow-accent/25 transition hover:shadow-accent/50">
            Browse the store <span aria-hidden="true">→</span>
          </Link>
        </div>
        <Suggestions />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Steps current={0} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-black tracking-tight md:text-4xl">
          Your cart <span className="text-lg font-semibold text-white/40">{cart.count} {cart.count === 1 ? 'key' : 'keys'}</span>
        </h1>
        <Link to="/store" className="text-sm font-semibold text-white/50 transition hover:text-white">← Continue shopping</Link>
      </div>

      <UndoBar removed={removed} onUndo={() => { if (removed) cart.restore(removed); setRemoved(null) }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {cart.items.map((item, i) => (
            <CartLine key={item.offer_id} item={item} index={i}
              onQuantity={(q) => cart.setQuantity(item.offer_id, q)} onRemove={() => remove(item)} />
          ))}
        </ul>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-3xl bg-panel/80 p-6 ring-1 ring-white/10 backdrop-blur-xl">
            <h2 className="text-lg font-black">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Row label={`Keys (${cart.count})`} value={formatPrice(cart.totalCents + savingsCents)} />
              {savingsCents > 0 && <Row label="Discounts" value={`− ${formatPrice(savingsCents)}`} className="text-emerald-400" />}
              <Row label="Delivery" value="Instant · free" className="text-emerald-400" />
              <div className="flex items-baseline justify-between border-t border-white/10 pt-4">
                <dt className="font-bold">Total</dt>
                <dd className="text-3xl font-black tracking-tight">{formatPrice(cart.totalCents)}</dd>
              </div>
            </dl>
            {savingsCents > 0 && (
              <p className="mt-4 rounded-2xl bg-emerald-400/10 px-4 py-2.5 text-center text-sm font-bold text-emerald-300 ring-1 ring-emerald-400/25">
                🎉 You're saving {formatPrice(savingsCents)}
              </p>
            )}
            <Link to="/checkout"
              className="group mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 text-lg font-black text-black shadow-lg shadow-accent/25 transition hover:shadow-accent/50 active:scale-[0.98]">
              {user ? 'Go to checkout' : 'Sign in to check out'}
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <p className="mt-3 text-center text-xs text-white/40">Prices and stock are checked again when you pay.</p>
          </div>
          <ul className="grid grid-cols-3 gap-2 text-center text-[11px] text-white/50">
            <Perk icon={<BoltIcon />} label="Instant keys" />
            <Perk icon={<LockIcon />} label="Secure checkout" />
            <Perk icon={<StarIcon />} label="Rated sellers" />
          </ul>
        </aside>
      </div>
    </div>
  )
}

type LineProps = { item: CartItem; index: number; onQuantity: (q: number) => void; onRemove: () => void }

function CartLine({ item, index, onQuantity, onRemove }: LineProps) {
  const lineSaving = item.old_price_cents ? (item.old_price_cents - item.unit_price_cents) * item.quantity : 0
  return (
    <li style={{ animationDelay: `${index * 60}ms` }}
      className="group flex animate-fade-up gap-4 rounded-3xl bg-panel/70 p-3 ring-1 ring-white/5 backdrop-blur transition hover:ring-white/15 sm:p-4">
      <Link to={`/product/${item.slug}`} className="w-20 shrink-0 overflow-hidden rounded-2xl sm:w-24">
        <Cover slug={item.slug} title={item.title} coverUrl={item.cover_url} className="aspect-[3/4] w-full transition duration-500 group-hover:scale-105" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/product/${item.slug}`} className="line-clamp-2 font-bold transition hover:text-accent">{item.title}</Link>
            <p className="mt-1 text-xs text-white/45">{item.platform} key · digital</p>
          </div>
          <button type="button" onClick={onRemove} aria-label={`Remove ${item.title}`}
            className="grid size-8 shrink-0 place-items-center rounded-full text-white/40 transition hover:bg-red-400/15 hover:text-red-300">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-white/60">
          <span className="scale-75 origin-left"><SellerAvatar name={item.seller} /></span>
          <span className="-ml-2">Sold by <span className="font-semibold text-white/80">{item.seller}</span></span>
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full bg-white/5 p-0.5 ring-1 ring-white/10">
              <StepButton label={`One fewer ${item.title}`} onClick={() => onQuantity(item.quantity - 1)} disabled={item.quantity <= 1}>−</StepButton>
              <span key={item.quantity} className="w-8 animate-scale-in text-center text-sm font-black tabular-nums">{item.quantity}</span>
              <StepButton label={`One more ${item.title}`} onClick={() => onQuantity(item.quantity + 1)} disabled={item.quantity >= item.stock}>+</StepButton>
            </div>
            {item.stock <= 2 && <span className="text-xs font-semibold text-amber-400">Only {item.stock} left</span>}
            {item.quantity >= item.stock && item.stock > 2 && <span className="text-xs text-white/40">Max {item.stock}</span>}
          </div>
          <div className="text-right">
            {lineSaving > 0 && <p className="text-xs font-semibold text-emerald-400">Save {formatPrice(lineSaving)}</p>}
            <p className="text-xl font-black tracking-tight tabular-nums">{formatPrice(item.unit_price_cents * item.quantity)}</p>
            {item.quantity > 1 && <p className="text-[11px] text-white/40">{formatPrice(item.unit_price_cents)} each</p>}
          </div>
        </div>
      </div>
    </li>
  )
}

function UndoBar({ removed, onUndo }: { removed: CartItem | null; onUndo: () => void }) {
  if (!removed) return null
  return (
    <div role="status" className="mt-4 flex animate-scale-in items-center justify-between gap-3 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm ring-1 ring-white/10">
      <span className="truncate text-white/70">Removed <span className="font-semibold text-white">{removed.title}</span></span>
      <button type="button" onClick={onUndo} className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-black text-black transition hover:bg-accent">Undo</button>
    </div>
  )
}

/** "You might like": the deals row, shown when the cart is empty. */
function Suggestions() {
  const { data } = useApi<ProductSummary[]>('/api/home/deals')
  if (!data || data.length === 0) return null
  return (
    <section className="mt-6">
      <h2 className="mb-4 text-xl font-black tracking-tight">Top deals right now</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {data.slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </div>
    </section>
  )
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label}
      className="grid size-8 place-items-center rounded-full text-lg leading-none transition hover:bg-white/10 active:scale-90 disabled:opacity-25">
      {children}
    </button>
  )
}

function Row({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-white/60">{label}</dt>
      <dd className={`font-semibold ${className}`}>{value}</dd>
    </div>
  )
}

function Perk({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <li className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/[0.03] px-2 py-3 ring-1 ring-white/5">
      <span className="text-accent">{icon}</span>
      {label}
    </li>
  )
}

const iconProps = { 'aria-hidden': true, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function CartIcon({ className = 'size-5' }: { className?: string }) {
  return <svg {...iconProps} className={className}><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="10" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></svg>
}
function BoltIcon() {
  return <svg {...iconProps} className="size-5"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>
}
function LockIcon() {
  return <svg {...iconProps} className="size-5"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
}
function StarIcon() {
  return <svg {...iconProps} className="size-5"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z" /></svg>
}
