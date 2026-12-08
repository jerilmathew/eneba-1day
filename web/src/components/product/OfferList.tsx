import { useState } from 'react'
import { useCart } from '../../lib/cart'
import { formatPrice } from '../../lib/format'
import type { Offer, ProductDetail } from '../../lib/types'
import { useReveal } from '../../lib/useReveal'
import SellerAvatar from './SellerAvatar'

type Sort = 'price' | 'rating'
const TOP_RATED = 4.7 // sellers at or above this rating get a badge

// Compare offers: every seller's offer for this product, so a buyer can choose.
// - three summary tiles (lowest price, biggest saving, best-rated seller);
// - a price track placing each seller between the cheapest and dearest offer;
// - offer cards, sortable by price or rating. The cheapest in-stock offer has
//   a glowing, circling border.
export default function OfferList({ product }: { product: ProductDetail }) {
  const { offers } = product
  const ref = useReveal<HTMLElement>()
  const [sort, setSort] = useState<Sort>('price')

  const inStock = offers.filter((o) => o.stock > 0)
  const best = inStock[0] // the API sends offers cheapest first
  const prices = offers.map((o) => o.price_cents)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const topSeller = [...offers].sort((a, b) => b.seller_rating - a.seller_rating)[0]
  const sorted = sort === 'price' ? offers : [...offers].sort((a, b) => b.seller_rating - a.seller_rating || a.price_cents - b.price_cents)

  return (
    <section id="offers" ref={ref} className="reveal mt-16 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-[rgb(var(--tint))] uppercase">{offers.length} sellers</p>
          <h2 className="mt-1 text-3xl font-black tracking-tight md:text-4xl">Compare offers</h2>
        </div>
        {/* Sort switch: a sliding pill behind the active option. */}
        <div role="radiogroup" aria-label="Sort offers" className="relative grid grid-cols-2 rounded-full bg-white/5 p-1 text-sm font-bold ring-1 ring-white/10">
          <span aria-hidden="true"
            className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-lg transition-transform duration-300 ease-out ${sort === 'rating' ? 'translate-x-full' : ''}`} />
          {(['price', 'rating'] as const).map((option) => (
            <button key={option} type="button" role="radio" aria-checked={sort === option} onClick={() => setSort(option)}
              className={`relative z-10 rounded-full px-4 py-1.5 transition-colors ${sort === option ? 'text-black' : 'text-white/60 hover:text-white'}`}>
              {option === 'price' ? 'Lowest price' : 'Top rated'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Lowest price" value={formatPrice(min)} detail={best ? `at ${best.seller}` : 'sold out'} accent />
        <Stat label="You save up to" value={max > min ? `${Math.round((1 - min / max) * 100)}%` : '—'}
          detail={max > min ? `${formatPrice(max - min)} vs the priciest offer` : 'all sellers charge the same'} />
        <Stat label="Top-rated seller" value={`★ ${topSeller.seller_rating.toFixed(1)}`} detail={topSeller.seller} />
      </div>

      {/* Price track: each seller as a dot between the cheapest and dearest offer. */}
      {max > min && (
        <div className="mt-3 rounded-3xl bg-panel/50 px-6 pt-10 pb-6 ring-1 ring-white/5 backdrop-blur">
          <div className="relative h-2 rounded-full bg-gradient-to-r from-accent via-[rgb(var(--tint))] to-white/20">
            {offers.map((offer, i) => {
              const left = ((offer.price_cents - min) / (max - min)) * 100
              const isBest = offer.id === best?.id
              return (
                <div key={offer.id} className="group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 animate-fade-in" style={{ left: `${left}%`, animationDelay: `${150 + i * 100}ms` }}>
                  <span className={`absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-lg px-2 py-1 text-xs font-bold whitespace-nowrap ${isBest ? 'bg-accent text-black' : 'bg-white/10 text-white/80'}`}>
                    {formatPrice(offer.price_cents)}
                  </span>
                  <span className={`block rounded-full ring-4 ring-ink transition-transform group-hover:scale-125 ${isBest ? 'size-5 bg-accent shadow-[0_0_20px] shadow-accent' : 'size-4 bg-white'}`} />
                  <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 text-[11px] whitespace-nowrap text-white/50">{offer.seller}</span>
                </div>
              )
            })}
          </div>
          <div className="mt-9 flex justify-between text-[11px] font-semibold tracking-wider text-white/30 uppercase">
            <span>Cheapest</span>
            <span>Priciest</span>
          </div>
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {sorted.map((offer, i) => (
          <OfferCard key={offer.id} offer={offer} product={product} rank={i + 1} best={offer.id === best?.id}
            savingCents={max - offer.price_cents} />
        ))}
      </ul>
    </section>
  )
}

function Stat({ label, value, detail, accent = false }: { label: string; value: string; detail: string; accent?: boolean }) {
  return (
    <div className={`min-w-0 rounded-2xl p-3 ring-1 backdrop-blur sm:rounded-3xl sm:p-5 ${accent ? 'bg-accent/10 ring-accent/30' : 'bg-panel/50 ring-white/5'}`}>
      <p className="truncate text-[11px] font-semibold text-white/50 sm:text-xs">{label}</p>
      <p className={`mt-1 truncate text-xl font-black tracking-tight sm:text-3xl ${accent ? 'text-accent' : ''}`}>{value}</p>
      <p className="mt-1 hidden truncate text-xs text-white/50 sm:block">{detail}</p>
    </div>
  )
}

type CardProps = { offer: Offer; product: ProductDetail; rank: number; best: boolean; savingCents: number }

function OfferCard({ offer, product, rank, best, savingCents }: CardProps) {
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
