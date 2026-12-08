import { useRef, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import type { ProductSummary } from '../lib/types'
import { discountPercent, formatPrice } from '../lib/format'
import { useTilt } from '../lib/useTilt'
import Cover from './Cover'
import HeartButton from './HeartButton'

// Product card: the cover inset in a rounded panel, with a platform chip and
// discount badge on it, then title, region and price. On hover it lifts, tilts
// towards the pointer in 3D, a shine follows the pointer, a gradient border
// lights up and an arrow button slides in.
// `index` staggers the fade-in, so a grid of cards appears one after another.
// Opening a card animates its cover into the product page's cover (a View
// Transition, see openProduct and index.css).
// `skipFocus` keeps a card out of the Tab order (for duplicate cards in a looping row).
export default function ProductCard({ product, index = 0, skipFocus = false }: { product: ProductSummary; index?: number; skipFocus?: boolean }) {
  const { slug, title, platform, region, cover_url, price_cents, old_price_cents } = product
  const { ref: cardRef, onPointerMove, onPointerLeave } = useTilt<HTMLDivElement>()
  const coverRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const to = `/product/${slug}`

  // The browser morphs the element named "product-cover" on the old page into
  // the one with the same name on the new page. Only the clicked card gets the
  // name, because one game can be on the page twice (deals and best sellers),
  // and a name used twice cancels the transition. Any cover still named on the
  // page (e.g. the current product's, when opening a related product) gives
  // its name up first.
  // Ctrl/Cmd-click (new tab) keeps the browser's normal behaviour.
  // Browsers with View Transitions morph the cover (see above). Others (e.g.
  // Safari before iOS 18) get the same effect by hand: the card passes where
  // its cover is on screen, and the product page animates its cover from there.
  function openProduct(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const box = coverRef.current?.getBoundingClientRect()
    const fromRect = box ? { x: box.left, y: box.top, width: box.width, height: box.height } : undefined

    if (!document.startViewTransition) {
      navigate(to, { state: { preview: product, fromRect } })
      return
    }
    document.querySelectorAll<HTMLElement>('[data-hero-cover]').forEach((el) => (el.style.viewTransitionName = 'none'))
    if (coverRef.current) coverRef.current.style.viewTransitionName = 'product-cover'
    // flushSync makes React draw the product page inside the transition, so
    // the browser can take its "after" picture.
    document.startViewTransition(() => flushSync(() => navigate(to, { state: { preview: product, viewTransition: true } })))
  }

  const discount = price_cents !== null && old_price_cents !== null ? discountPercent(price_cents, old_price_cents) : null
  const soldOut = price_cents === null

  return (
    // The fade-in animation sits on the outer link; the tilt on the inner
    // card. (A finished animation keeps control of `transform`, so both on one
    // element would cancel the tilt.)
    <Link
      to={to}
      // The card's data goes along, so the product page can show the cover,
      // title and price straight away while the rest loads.
      state={{ preview: product }}
      onClick={openProduct}
      tabIndex={skipFocus ? -1 : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{ animationDelay: `${Math.min(index, 11) * 40}ms` }}
      className="group block animate-fade-up rounded-[1.25rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <div
        ref={cardRef}
        style={{ transform: 'perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(var(--lift, 0px))' }}
        className="gradient-border relative flex flex-col overflow-hidden rounded-[1.25rem] bg-gradient-to-b from-panel-hi to-panel p-1.5 ring-1 ring-white/[0.06] transition-[transform,box-shadow] duration-300 ease-out group-hover:shadow-2xl group-hover:shadow-violet/30 group-hover:[--lift:-6px] group-active:scale-[0.97]"
      >
        {/* Cover, inset in the card with its own rounded corners. */}
        <div ref={coverRef} className="relative overflow-hidden rounded-2xl">
          <Cover slug={slug} title={title} coverUrl={cover_url}
            className={`aspect-[3/4] w-full transition-transform duration-500 ease-out group-hover:scale-[1.06] ${soldOut ? 'grayscale' : ''}`} />
          {/* Shine that follows the pointer. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: 'radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgb(255 255 255 / 0.22), transparent 50%)' }} />
          {/* A soft shade at the top so the chips read on any cover. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/50 to-transparent" />
          <span className="absolute top-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2 py-1 text-[10px] font-bold tracking-wide text-white ring-1 ring-white/15 backdrop-blur-md">
            <span className="size-1.5 rounded-full" style={{ background: PLATFORM_COLORS[platform] ?? '#fff' }} />
            {platform}
          </span>
          {discount !== null && (
            <span className="absolute top-2 right-2 rounded-lg bg-accent px-1.5 py-0.5 text-[11px] font-black text-black shadow-lg shadow-black/30">
              -{discount}%
            </span>
          )}
          <HeartButton product={product} className="absolute right-2 bottom-2" tabIndex={skipFocus ? -1 : undefined} />
          {soldOut && (
            <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-xs font-bold backdrop-blur">Sold out</span>
          )}
        </div>

        {/* Info: fixed heights (two title lines, one price row), so every card
            in a row ends up the same size without empty gaps. */}
        <div className="px-2 pt-3 pb-2">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm leading-5 font-bold transition-colors group-hover:text-accent">{title}</h3>
          <p className="mt-1 text-[11px] font-medium tracking-wide text-white/40 uppercase">{region} · key</p>
          <div className="mt-3 flex h-10 items-end justify-between gap-2">
            {soldOut ? (
              <span className="text-sm font-semibold text-white/40">Out of stock</span>
            ) : (
              <div className="min-w-0 leading-none">
                {old_price_cents !== null && <span className="block text-[11px] text-white/35 line-through">{formatPrice(old_price_cents)}</span>}
                <span className="mt-1 block text-xl font-black tracking-tight">{formatPrice(price_cents)}</span>
              </div>
            )}
            {/* Arrow button that slides in on hover (on touch screens it simply shows). */}
            <span aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white transition duration-300 group-hover:bg-accent group-hover:text-black [@media(hover:hover)]:translate-x-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:translate-x-0 [@media(hover:hover)]:group-hover:opacity-100">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

// Small dot in the platform chip, in each platform's own colour.
const PLATFORM_COLORS: Record<string, string> = {
  Steam: '#66c0f4',
  PSN: '#2e8bff',
  Xbox: '#3dd54a',
  Nintendo: '#ff3b3b',
}
