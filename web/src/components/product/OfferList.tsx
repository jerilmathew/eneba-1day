import { useState } from 'react'
import { useCart } from '../../lib/cart'
import { formatPrice } from '../../lib/format'
import type { Offer, ProductDetail } from '../../lib/types'
import { useCountUp } from '../../lib/useCountUp'
import { useReveal } from '../../lib/useReveal'
import SellerAvatar from './SellerAvatar'

type Sort = 'price' | 'value' | 'rating'
const SORTS: [Sort, string][] = [['price', 'Lowest price'], ['value', 'Best value'], ['rating', 'Top rated']]
const TOP_RATED = 4.7 // sellers at or above this rating get a badge

/**
 * "Value" balances price and trust: how cheap an offer is (0 = priciest,
 * 1 = cheapest) plus how well rated its seller is (0 = lowest, 1 = highest)
 * among this product's in-stock offers. The highest total is the best value.
 */
function valueScores(offers: Offer[]): Map<number, number> {
  const live = offers.filter((o) => o.stock > 0)
  const prices = live.map((o) => o.price_cents)
  const ratings = live.map((o) => o.seller_rating)
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values) || 1
  return new Map(live.map((o) => [
    o.id,
    (Math.max(...prices) - o.price_cents) / spread(prices) + (o.seller_rating - Math.min(...ratings)) / spread(ratings),
  ]))
}

// Compare offers: every seller's offer for this product, so a buyer can choose.
// - three summary tiles: lowest price (with the saving as a ring), best value,
//   and the top-rated seller; their numbers count up when they appear;
// - a value podium ranking the sellers by price and rating together;
// - offer cards, sortable by price, value or rating.
export default function OfferList({ product }: { product: ProductDetail }) {
  const { offers } = product
  const ref = useReveal<HTMLElement>()
  const [sort, setSort] = useState<Sort>('price')

  const inStock = offers.filter((o) => o.stock > 0)
  const best = inStock[0] // the API sends offers cheapest first
  const prices = offers.map((o) => o.price_cents)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const scores = valueScores(offers)
  const bestValue = inStock.length > 1 ? [...inStock].sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0))[0] : undefined
  const topSeller = [...offers].sort((a, b) => b.seller_rating - a.seller_rating)[0]
  const sorted =
    sort === 'price' ? offers
    : sort === 'rating' ? [...offers].sort((a, b) => b.seller_rating - a.seller_rating || a.price_cents - b.price_cents)
    : [...offers].sort((a, b) => (scores.get(b.id) ?? -1) - (scores.get(a.id) ?? -1))
  const savePercent = max > min ? Math.round((1 - min / max) * 100) : 0
  const sortIndex = SORTS.findIndex(([s]) => s === sort)

  return (
    <section id="offers" ref={ref} className="reveal mt-16 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-[rgb(var(--tint))] uppercase">{offers.length} sellers</p>
          <h2 className="mt-1 text-3xl font-black tracking-tight md:text-4xl">Compare offers</h2>
        </div>
        {/* Sort switch: a white pill slides behind the active option. */}
        <div role="radiogroup" aria-label="Sort offers" className="relative grid grid-cols-3 rounded-full bg-white/5 p-1 text-xs font-bold ring-1 ring-white/10 sm:text-sm">
          <span aria-hidden="true" className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-white shadow-lg transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${sortIndex * 100}%)` }} />
          {SORTS.map(([option, label]) => (
            <button key={option} type="button" role="radio" aria-checked={sort === option} onClick={() => setSort(option)}
              className={`relative z-10 rounded-full px-3 py-1.5 whitespace-nowrap transition-colors sm:px-4 ${sort === option ? 'text-black' : 'text-white/60 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {/* Lowest price, with the saving against the priciest offer as a ring. */}
        <Tile accent>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white/55">Lowest price</p>
              <p className="mt-1 text-3xl font-black tracking-tight text-accent tabular-nums"><CountMoney cents={min} /></p>
              <p className="mt-1 truncate text-xs text-white/55">{best ? `at ${best.seller}` : 'sold out'}</p>
            </div>
            {savePercent > 0 && <SaveRing percent={savePercent} />}
          </div>
        </Tile>

        {/* Best value: the best balance of price and rating. */}
        <Tile>
          <p className="text-xs font-semibold text-white/55">Best value</p>
          {bestValue ? (
            <div className="mt-2 flex items-center gap-3">
              <SellerAvatar name={bestValue.seller} />
              <div className="min-w-0">
                <p className="truncate text-lg font-black">{bestValue.seller}</p>
                <p className="text-xs text-white/55">★ {bestValue.seller_rating.toFixed(1)} for {formatPrice(bestValue.price_cents)}</p>
              </div>
            </div>
          ) : <p className="mt-2 text-sm text-white/50">Only one seller has keys</p>}
          <p className="mt-2 text-[11px] text-white/35">Balances price and seller rating</p>
        </Tile>

        {/* Top-rated seller, with partly filled stars. */}
        <Tile>
          <p className="text-xs font-semibold text-white/55">Top-rated seller</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight tabular-nums"><CountNumber value={topSeller.seller_rating} decimals={1} /></span>
            <Stars rating={topSeller.seller_rating} />
          </p>
          <p className="mt-1 truncate text-xs text-white/55">{topSeller.seller}</p>
        </Tile>
      </div>

      {inStock.length > 1 && <ValuePodium offers={offers} scores={scores} bestId={best?.id} />}

      <ul className="mt-6 space-y-3">
        {sorted.map((offer, i) => (
          <OfferCard key={offer.id} offer={offer} product={product} rank={i + 1} best={offer.id === best?.id}
            bestValue={offer.id === bestValue?.id && bestValue.id !== best?.id} savingCents={max - offer.price_cents} />
        ))}
      </ul>
    </section>
  )
}

function Tile({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <div className={`relative min-w-0 overflow-hidden rounded-3xl p-5 ring-1 backdrop-blur ${accent ? 'bg-accent/[0.08] ring-accent/30' : 'bg-panel/50 ring-white/5'}`}>
      {accent && <span aria-hidden="true" className="absolute -top-10 -right-10 size-32 rounded-full bg-accent/15 blur-2xl" />}
      <div className="relative">{children}</div>
    </div>
  )
}

function CountMoney({ cents }: { cents: number }) {
  return <>{formatPrice(Math.round(useCountUp(cents)))}</>
}

function CountNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  return <>{useCountUp(value).toFixed(decimals)}</>
}

/** Ring that fills to the saving, e.g. "-26%". */
function SaveRing({ percent }: { percent: number }) {
  const shown = useCountUp(percent)
  const r = 26
  const length = 2 * Math.PI * r
  return (
    <div className="relative grid size-20 shrink-0 place-items-center" title={`Save up to ${percent}% compared with the priciest offer`}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="#34d399" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={length} strokeDashoffset={length * (1 - shown / 100)} />
      </svg>
      <div className="text-center leading-none">
        <p className="text-base font-black text-emerald-300">-{Math.round(shown)}%</p>
        <p className="mt-0.5 text-[9px] font-bold tracking-wider text-white/45 uppercase">save</p>
      </div>
    </div>
  )
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="relative inline-block text-lg leading-none tracking-tight" aria-label={`${rating} out of 5 stars`}>
      <span className="text-white/15">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-accent" style={{ width: `${(rating / 5) * 100}%` }}>★★★★★</span>
    </span>
  )
}

/**
 * Value podium: the in-stock sellers ranked by value score (price and rating
 * together), standing on 1st / 2nd / 3rd place blocks in podium order
 * (2nd, 1st, 3rd). The blocks rise in when the section appears.
 */
function ValuePodium({ offers, scores, bestId }: { offers: Offer[]; scores: Map<number, number>; bestId?: number }) {
  const ranked = offers.filter((o) => o.stock > 0).sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0)).slice(0, 3)
  // Podium order: 2nd on the left, 1st in the middle, 3rd on the right.
  const order = ranked.length === 3 ? [ranked[1], ranked[0], ranked[2]] : ranked.length === 2 ? [ranked[1], ranked[0]] : ranked
  const heights = ['h-36 sm:h-40', 'h-24 sm:h-28', 'h-16 sm:h-20'] // by rank: 1st, 2nd, 3rd
  const medals = ['from-accent to-amber-600', 'from-slate-200 to-slate-400', 'from-orange-300 to-orange-700']

  return (
    <div className="mt-3 rounded-3xl bg-panel/50 px-4 pt-5 ring-1 ring-white/5 backdrop-blur sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-black">Value podium</p>
        <p className="text-xs text-white/45">Ranked by price and seller rating together</p>
      </div>

      <div className="mt-6 flex items-end justify-center gap-2 sm:gap-4">
        {order.map((offer) => {
          const rank = ranked.indexOf(offer) // 0 = winner
          const first = rank === 0
          return (
            <div key={offer.id} className="flex w-1/3 max-w-52 flex-col items-center">
              {/* Seller on top of the block */}
              <div className="relative flex flex-col items-center text-center" style={{ animation: `fade-up 0.5s cubic-bezier(0.2,0.7,0.2,1) ${300 + rank * 150}ms both` }}>
                {first && <span aria-hidden="true" className="mb-1 text-2xl drop-shadow-[0_0_12px_rgb(255_199_0/0.8)]">👑</span>}
                <div className={`rounded-2xl p-0.5 ${first ? 'bg-gradient-to-br from-accent to-amber-600 shadow-lg shadow-accent/40' : 'bg-white/15'}`}>
                  <SellerAvatar name={offer.seller} />
                </div>
                <p className="mt-2 max-w-full truncate text-sm font-bold">{offer.seller}</p>
                <p className={`text-lg font-black tabular-nums ${first ? 'text-accent' : ''}`}>{formatPrice(offer.price_cents)}</p>
                <div className="mt-1 mb-3 flex flex-wrap justify-center gap-1 text-[11px]">
                  <span className="rounded-full bg-white/10 px-2 py-0.5"><span className="text-accent">★</span> {offer.seller_rating.toFixed(1)}</span>
                  {offer.id === bestId && <span className="rounded-full bg-accent/15 px-2 py-0.5 font-bold text-accent">Cheapest</span>}
                </div>
              </div>
              {/* The block, rising from the floor */}
              <div className={`relative w-full origin-bottom overflow-hidden rounded-t-2xl ${heights[rank]} ${
                first ? 'bg-gradient-to-b from-[rgb(var(--tint)/0.55)] to-[rgb(var(--tint)/0.12)] ring-1 ring-[rgb(var(--tint)/0.5)]' : 'bg-gradient-to-b from-white/[0.12] to-white/[0.03] ring-1 ring-white/10'
              }`} style={{ animation: `rise 0.6s cubic-bezier(0.2,0.8,0.2,1) ${150 + rank * 150}ms both` }}>
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-white/40" />
                <span className={`absolute inset-x-0 top-3 mx-auto grid size-9 place-items-center rounded-full bg-gradient-to-br text-sm font-black text-black shadow-lg ${medals[rank]}`}>
                  {rank + 1}
                </span>
                {first && <span className="absolute inset-x-0 bottom-3 text-center text-[10px] font-black tracking-[0.2em] text-white/80 uppercase">Best value</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

type CardProps = { offer: Offer; product: ProductDetail; rank: number; best: boolean; bestValue: boolean; savingCents: number }

function OfferCard({ offer, product, rank, best, bestValue, savingCents }: CardProps) {
  const cart = useCart()
  const [bursts, setBursts] = useState<number[]>([]) // one "+1" per click, removed after it floats away
  const inCart = cart.items.find((i) => i.offer_id === offer.id)?.quantity ?? 0
  const soldOut = offer.stock === 0
  const full = inCart >= offer.stock

  function addToCart() {
    cart.add({
      offer_id: offer.id,
      slug: product.slug,
      title: product.title,
      cover_url: product.cover_url,
      platform: product.platform,
      seller: offer.seller,
      unit_price_cents: offer.price_cents,
      old_price_cents: offer.old_price_cents,
      stock: offer.stock,
    })
    const id = Date.now()
    setBursts((current) => [...current, id])
    setTimeout(() => setBursts((current) => current.filter((b) => b !== id)), 700)
  }

  return (
    <li style={{ animationDelay: `${rank * 60}ms` }}
      className={`group animate-fade-up rounded-3xl transition duration-300 hover:-translate-y-0.5 ${best ? 'spin-border shadow-2xl shadow-accent/10' : ''}`}>
      <div className={`relative flex flex-wrap items-center gap-4 overflow-hidden rounded-3xl p-4 sm:flex-nowrap sm:gap-5 sm:p-5 ${
        best ? 'bg-[#1d1338]' : 'bg-panel/60 ring-1 ring-white/5 group-hover:bg-panel group-hover:ring-white/15'
      } ${soldOut ? 'opacity-60' : ''}`}>
        {/* Soft light sweeping across the card on hover. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent transition-transform duration-700 group-hover:translate-x-[400%]" />

        <span className={`hidden w-8 text-center text-2xl font-black tabular-nums sm:block ${best ? 'text-accent' : 'text-white/20'}`}>{rank}</span>
        <SellerAvatar name={offer.seller} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-bold">{offer.seller}</p>
            {best && <Badge className="bg-accent text-black">Best price</Badge>}
            {bestValue && <Badge className="bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">Best value</Badge>}
            {offer.seller_rating >= TOP_RATED && <Badge className="bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">✓ Top rated</Badge>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <Chip><span className="text-accent">★</span> {offer.seller_rating.toFixed(1)}</Chip>
            <Chip><StockMeter stock={offer.stock} /></Chip>
            <Chip className="hidden sm:inline-flex">⚡ Instant</Chip>
          </div>
        </div>

        <div className="ml-auto text-right">
          {offer.old_price_cents !== null && (
            <p className="text-xs text-white/40"><span className="line-through">{formatPrice(offer.old_price_cents)}</span></p>
          )}
          <p className={`text-3xl font-black tracking-tight tabular-nums ${best ? 'text-accent' : ''}`}>{formatPrice(offer.price_cents)}</p>
          {savingCents > 0 && <p className="text-xs font-semibold text-emerald-400">Save {formatPrice(savingCents)}</p>}
        </div>

        <div className="relative w-full sm:w-auto">
          {bursts.map((id) => (
            <span key={id} aria-hidden="true" className="absolute -top-2 left-1/2 animate-[float-up_0.7s_ease-out_forwards] text-sm font-black text-accent">+1</span>
          ))}
          <button type="button" onClick={addToCart} disabled={soldOut || full}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-black transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto ${
              best ? 'bg-accent text-black shadow-lg shadow-accent/30 hover:shadow-accent/60' : 'bg-white text-black hover:bg-accent'
            }`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {inCart > 0 ? <path d="M5 12l5 5L20 7" /> : <><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><path d="M12 9v4M10 11h4" /></>}
            </svg>
            {soldOut ? 'Sold out' : full ? 'All in cart' : inCart > 0 ? `In cart · ${inCart}` : 'Add to cart'}
          </button>
        </div>
      </div>
    </li>
  )
}

function Badge({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-black tracking-wider uppercase ${className}`}>{children}</span>
}

function Chip({ children, className = 'inline-flex' }: { children: React.ReactNode; className?: string }) {
  return <span className={`items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 whitespace-nowrap text-white/70 ring-1 ring-white/10 ${className}`}>{children}</span>
}

/** Up to five bars for the keys left; amber when only a few remain. */
function StockMeter({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-white/40">Sold out</span>
  const low = stock <= 2
  return (
    <>
      <span className="inline-flex items-end gap-0.5">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={`w-1 rounded-full ${i < stock ? (low ? 'bg-amber-400' : 'bg-emerald-400') : 'bg-white/15'}`} style={{ height: `${6 + i * 2}px` }} />
        ))}
      </span>
      <span className={low ? 'text-amber-400' : ''}>{low ? `Only ${stock} left` : `${stock} keys`}</span>
    </>
  )
}
