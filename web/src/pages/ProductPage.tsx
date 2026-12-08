import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { api, cached } from '../lib/api'
import { discountPercent, formatPrice, typeLabel } from '../lib/format'
import type { ProductDetail, ProductSummary } from '../lib/types'
import { addRecent } from '../lib/recent'
import { useCoverColor } from '../lib/useCoverColor'
import { useIsBackNavigation } from '../lib/useScrollRestoration'
import { useTilt } from '../lib/useTilt'
import Cover from '../components/Cover'
import HeartButton from '../components/HeartButton'
import OfferList from '../components/product/OfferList'
import RelatedRow from '../components/product/RelatedRow'
import SellerAvatar from '../components/product/SellerAvatar'

// One product, laid out like a game's own landing page:
// - its cover, blurred and enlarged, fills the top of the page as a backdrop;
// - the page is tinted with the cover's main colour (useCoverColor), so every
//   game looks different;
// - a buy panel with the best offer stays in view while you scroll (desktop),
//   or as a bar at the bottom of the screen (phone);
// - then all seller offers, and more products on the same platform.
// Opened from a product card, the card's cover flies into place here (a View
// Transition). For that, the cover, title and price show at once from the
// card's data (`preview`), while the description and offers load.
export default function ProductPage() {
  const { slug = '' } = useParams()
  const location = useLocation()
  // A product seen before this visit shows at once (lib/api.ts) and refreshes.
  const [product, setProduct] = useState<ProductDetail | null>(() => cached<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`) ?? null)
  const [error, setError] = useState<string | null>(null)
  const [loadedSlug, setLoadedSlug] = useState<string | null>(() => (product ? slug : null))

  const loaded = loadedSlug === slug ? product : null
  const state = location.state as { preview?: ProductSummary; fromRect?: DOMRectInit } | null
  const preview = state?.preview
  const fromRect = state?.fromRect // where the clicked card's cover was (no View Transitions)
  const heroRef = useRef<HTMLDivElement>(null)
  const isBack = useIsBackNavigation() // Back/Forward: no fly-in from an old card position
  const shown: ProductSummary | null = loaded ?? (preview?.slug === slug ? preview : null)
  const tint = useCoverColor(shown?.cover_url ?? null)
  const tilt = useTilt<HTMLDivElement>(16)

  // Start each product at the top. A layout effect runs before the browser
  // paints, so the transition's "after" picture is already scrolled up.
  // Without View Transitions (e.g. Safari before iOS 18) the cover is animated
  // by hand instead: it starts where the card's cover was and moves into place.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    const hero = heroRef.current
    if (isBack || !fromRect || !hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const to = hero.getBoundingClientRect()
    const scale = (fromRect.width ?? to.width) / to.width
    const animation = hero.animate(
      [
        { transform: `translate(${(fromRect.x ?? 0) - to.left}px, ${(fromRect.y ?? 0) - to.top}px) scale(${scale})`, transformOrigin: 'top left' },
        { transform: 'none', transformOrigin: 'top left' },
      ],
      { duration: 380, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' },
    )
    hero.style.zIndex = '30' // fly above the text while moving
    animation.onfinish = () => (hero.style.zIndex = '')
    return () => animation.cancel()
  }, [slug, fromRect, isBack])

  useEffect(() => {
    let cancelled = false // ignore a slow response after navigating to another product
    api<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (cancelled) return
        setProduct(data)
        setError(null)
        setLoadedSlug(slug)
        addRecent(data) // for "Recently viewed"
      })
      .catch((e: Error) => {
        if (cancelled) return
        setError(e.message)
        setLoadedSlug(slug)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  if (loadedSlug === slug && (error || !product)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="text-6xl">🎮</p>
        <h1 className="mt-4 text-2xl font-black">{error ?? 'Product not found'}</h1>
        <Link to="/store" className="mt-6 inline-block rounded-full bg-accent px-6 py-3 font-bold text-black">Back to the store</Link>
      </div>
    )
  }

  if (!shown) return <LoadingState />

  const { title, platform, region, type, release_date, cover_url, price_cents, old_price_cents } = shown
  const offers = loaded?.offers ?? []
  const inStock = offers.filter((o) => o.stock > 0)
  const best = inStock[0] // offers come cheapest first
  const keysLeft = inStock.reduce((sum, o) => sum + o.stock, 0)
  const wait = '…' // shown in facts until the details arrive
  const released = release_date ? new Date(release_date) : null

  // --tint is the cover colour as "r g b"; violet until it is known.
  const style = { '--tint': tint ?? '138 43 226' } as CSSProperties

  return (
    <div style={style} className="relative">
      {/* Backdrop: the cover, blurred and slowly zooming, fading into the page. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-20 h-[42rem] overflow-hidden">
        {cover_url && (
          <img src={cover_url} alt="" className="h-full w-full animate-backdrop object-cover opacity-40 blur-3xl saturate-150" />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_30%_30%,rgb(var(--tint)/0.35),transparent)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/70 to-ink" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-28 lg:pb-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-white/50">
          <Link to="/store" className="transition hover:text-white">Store</Link>
          <span>/</span>
          <Link to={`/store?platform=${encodeURIComponent(platform)}`} className="transition hover:text-white">{platform}</Link>
          <span>/</span>
          <span className="truncate text-white/80">{title}</span>
        </nav>

        <div className="mt-6 grid gap-8 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr_320px] lg:gap-10">
          {/* Cover: tilts towards the mouse, with a shine and a coloured glow. */}
          {/* Arriving from a card, the cover flies in, so it skips its own fade-in. */}
          <div className={`mx-auto w-52 md:w-full ${preview ? '' : 'animate-fade-up'}`} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
            <div
              ref={tilt.ref}
              style={{ transform: 'perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))' }}
              className="relative transition-transform duration-300 ease-out"
            >
              <div aria-hidden="true" className="absolute -inset-6 rounded-[2rem] bg-[rgb(var(--tint)/0.45)] blur-3xl" />
              {/* The View Transition target. Keyed by slug: a fresh element per
                  product, since a card click may have cleared the old one's name. */}
              <div key={slug} ref={heroRef} data-hero-cover style={{ viewTransitionName: 'product-cover' }} className="relative">
                <Cover slug={slug} title={title} coverUrl={cover_url}
                  className="aspect-[3/4] w-full rounded-2xl shadow-2xl shadow-black/60 ring-1 ring-white/15" />
              </div>
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-2xl"
                style={{ background: 'radial-gradient(circle at var(--mx, 30%) var(--my, 20%), rgb(255 255 255 / 0.25), transparent 45%)' }} />
            </div>
          </div>

          {/* Title, facts and description. */}
          <div className="animate-fade-up [animation-delay:40ms]">
            <span className="inline-flex items-center gap-2 rounded-full bg-[rgb(var(--tint)/0.15)] px-3 py-1 text-xs font-bold tracking-wider text-[rgb(var(--tint))] uppercase ring-1 ring-[rgb(var(--tint)/0.4)]">
              <span className="size-1.5 rounded-full bg-[rgb(var(--tint))]" />
              {typeLabel(type)}
            </span>
            <HeartButton product={shown} className="ml-3 inline-grid size-8 align-middle" />
            <h1 className="mt-4 text-4xl leading-[1.05] font-black tracking-tight text-balance drop-shadow-lg md:text-5xl lg:text-6xl">{title}</h1>
            {loaded
              ? <p className="mt-5 max-w-prose animate-fade-in text-lg leading-relaxed text-white/75">{loaded.description}</p>
              : <div className="mt-5 max-w-prose space-y-2"><div className="skeleton h-5 rounded" /><div className="skeleton h-5 w-2/3 rounded" /></div>}

            <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Fact icon="🎮" label="Platform" value={platform} />
              <Fact icon="🌍" label="Region" value={region === 'Global' ? 'Global' : region} />
              <Fact icon="📅" label="Released" value={released ? released.toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} />
              <Fact icon="🏪" label="Sellers" value={loaded ? `${offers.length} offers` : wait} />
              <Fact icon="🔑" label="Keys in stock" value={loaded ? String(keysLeft) : wait} />
              <Fact icon="⚡" label="Delivery" value="Instant, digital" />
            </dl>
          </div>

          {/* Buy panel: sticks while scrolling on large screens. */}
          <aside className="animate-fade-up [animation-delay:80ms] md:col-span-2 lg:col-span-1">
            <div className="rounded-3xl bg-panel/80 p-6 shadow-2xl shadow-[rgb(var(--tint)/0.15)] ring-1 ring-[rgb(var(--tint)/0.35)] backdrop-blur-xl lg:sticky lg:top-24">
              {!loaded ? (
                <div className="space-y-4">
                  <div className="skeleton h-4 w-24 rounded" />
                  <div className="skeleton h-12 w-40 rounded-lg" />
                  <div className="skeleton h-16 rounded-2xl" />
                  <div className="skeleton h-12 rounded-2xl" />
                </div>
              ) : best && price_cents !== null ? (
                <>
                  <p className="text-xs font-bold tracking-widest text-white/50 uppercase">Best price</p>
                  <div className="mt-2 flex flex-wrap items-baseline gap-3">
                    <span className="text-5xl font-black tracking-tight">{formatPrice(price_cents)}</span>
                    {old_price_cents !== null && (
                      <span className="rounded-lg bg-accent px-2 py-1 text-sm font-black text-black">-{discountPercent(price_cents, old_price_cents)}%</span>
                    )}
                  </div>
                  {old_price_cents !== null && (
                    <p className="mt-1 text-sm text-white/50">
                      <span className="line-through">{formatPrice(old_price_cents)}</span>
                      <span className="ml-2 font-semibold text-emerald-400">You save {formatPrice(old_price_cents - price_cents)}</span>
                    </p>
                  )}
                  <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                    <SellerAvatar name={best.seller} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{best.seller}</p>
                      <p className="text-xs text-white/50"><span className="text-accent">★</span> {best.seller_rating.toFixed(1)} seller rating</p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-400">{best.stock} in stock</span>
                  </div>
                  <a href="#offers" className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-black text-black shadow-lg shadow-accent/25 transition hover:shadow-accent/50 active:scale-[0.98]">
                    Compare {offers.length} offers <span aria-hidden="true">↓</span>
                  </a>
                  <ul className="mt-5 space-y-2 text-sm text-white/60">
                    <li>⚡ Key shown instantly after payment</li>
                    <li>🌍 Activates {region === 'Global' ? 'worldwide' : `in the ${region}`} on {platform}</li>
                  </ul>
                </>
              ) : (
                <>
                  <p className="text-2xl font-black">Sold out</p>
                  <p className="mt-2 text-sm text-white/60">Every seller has run out of keys for this product.</p>
                </>
              )}
            </div>
          </aside>
        </div>

        {loaded && <OfferList product={loaded} />}
        {loaded && <RelatedRow platform={platform} excludeSlug={slug} />}
      </div>

      {/* Phone: price bar fixed to the bottom of the screen. */}
      {loaded && best && price_cents !== null && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-white/10 bg-ink/85 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div>
            <p className="text-xs text-white/50">Best price · {best.seller}</p>
            <p className="text-2xl font-black">{formatPrice(price_cents)}</p>
          </div>
          <a href="#offers" className="rounded-xl bg-accent px-5 py-3 text-sm font-black text-black">See offers</a>
        </div>
      )}
    </div>
  )
}

function Fact({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10 backdrop-blur transition hover:bg-white/10 hover:ring-[rgb(var(--tint)/0.4)]">
      <dt className="flex items-center gap-1.5 text-xs text-white/50"><span aria-hidden="true">{icon}</span>{label}</dt>
      <dd className="mt-1 truncate text-sm font-bold">{value}</dd>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr_320px]">
      <div className="skeleton mx-auto aspect-[3/4] w-52 rounded-2xl md:w-full" />
      <div className="space-y-4">
        <div className="skeleton h-6 w-24 rounded-full" />
        <div className="skeleton h-14 w-3/4 rounded-xl" />
        <div className="skeleton h-20 rounded-xl" />
        <p className="text-sm text-white/50">Loading… the first request can take about 30 seconds while the API wakes up.</p>
      </div>
      <div className="skeleton hidden h-80 rounded-3xl lg:block" />
    </div>
  )
}
