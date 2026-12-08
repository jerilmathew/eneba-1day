import { useEffect, useRef } from 'react'
import { useApi } from '../../lib/useApi'
import { useReveal } from '../../lib/useReveal'
import type { ProductSummary } from '../../lib/types'
import ProductCard from '../ProductCard'

const SPEED = 40 // pixels per second
const RESUME_AFTER = 1500 // ms after the last touch, drag or scroll

// A product row that drifts sideways on its own and loops (used for "deals").
// - It pauses while the mouse is over it or a finger is on it.
// - It is a normal scrollable row, so you can swipe or drag it; a hard swipe
//   keeps going with the browser's own momentum.
// - 1.5 s after you let go it carries on from wherever you left it.
// The cards are rendered twice, side by side: once the first set has scrolled
// out of view, the row jumps back by exactly one set, which looks seamless.
// People who ask for reduced motion get a still row.
export default function MarqueeRowBlock({ title, source }: { title: string; source: string }) {
  const { data: products, error } = useApi<ProductSummary[]>(source)
  const sectionRef = useReveal<HTMLElement>()
  const rowRef = useRef<HTMLDivElement>(null)
  const secondSetRef = useRef<HTMLDivElement>(null)
  const hovering = useRef(false)
  const pressing = useRef(false)
  const lastInteraction = useRef(0)

  useEffect(() => {
    const row = rowRef.current
    if (!row || !products || products.length === 0) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let position = row.scrollLeft // exact position (scrollLeft gets rounded)
    let lastSet = row.scrollLeft // where we last moved it ourselves
    let lastTime = performance.now()
    let frame = 0

    // Width of one set of cards: where the copy starts, measured from the first card.
    const first = row.firstElementChild as HTMLElement | null
    const loopWidth = () => (secondSetRef.current && first ? secondSetRef.current.offsetLeft - first.offsetLeft : 0)
    // Too few cards to fill the row twice over: nothing to loop.
    if (loopWidth() <= row.clientWidth) return

    // Any scroll we didn't cause ourselves is the visitor: follow it, and
    // keep the position inside the loop when they swipe past either end.
    function onScroll() {
      if (!row) return
      if (Math.abs(row.scrollLeft - lastSet) > 2) {
        lastInteraction.current = performance.now()
        const width = loopWidth()
        if (row.scrollLeft >= width) row.scrollLeft -= width
        else if (row.scrollLeft < 1) row.scrollLeft += width
        position = lastSet = row.scrollLeft
      }
    }

    function tick(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05) // a slow frame or a tab switch moves it at most a little
      lastTime = now
      const idle = !hovering.current && !pressing.current && now - lastInteraction.current > RESUME_AFTER
      if (row && idle) {
        position += SPEED * dt
        if (position >= loopWidth()) position -= loopWidth() // the copy is now where the first set was
        row.scrollLeft = position
        lastSet = row.scrollLeft
      }
      frame = requestAnimationFrame(tick)
    }

    // Start a little way in, so a swipe to the left right away has somewhere to go.
    if (row.scrollLeft < 1) row.scrollLeft = loopWidth() * 0.5
    position = lastSet = row.scrollLeft

    row.addEventListener('scroll', onScroll, { passive: true })
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      row.removeEventListener('scroll', onScroll)
    }
  }, [products])

  function scroll(direction: 1 | -1) {
    const row = rowRef.current
    lastInteraction.current = performance.now()
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' })
  }

  const release = () => {
    pressing.current = false
    lastInteraction.current = performance.now()
  }

  return (
    <section ref={sectionRef} className="reveal">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight md:text-3xl">
          <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-accent to-pink" />
          {title}
          <span className="hidden items-center gap-1.5 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-bold tracking-wide text-accent ring-1 ring-accent/25 sm:inline-flex">
            <span className="size-1.5 animate-pulse rounded-full bg-accent" />
            Live
          </span>
        </h2>
        <div className="hidden gap-2 sm:flex">
          {([-1, 1] as const).map((direction) => (
            <button key={direction} type="button" onClick={() => scroll(direction)}
              aria-label={direction === -1 ? `Scroll ${title} left` : `Scroll ${title} right`}
              className="grid size-10 place-items-center rounded-full bg-white/5 text-xl ring-1 ring-white/10 transition hover:bg-white/15 active:scale-90">
              {direction === -1 ? '‹' : '›'}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="text-sm text-red-200">Couldn't load this section: {error}</p>
      ) : (
        <div
          ref={rowRef}
          onMouseEnter={() => (hovering.current = true)}
          onMouseLeave={() => { hovering.current = false; lastInteraction.current = performance.now() }}
          onPointerDown={() => (pressing.current = true)}
          onPointerUp={release}
          onPointerCancel={release}
          onTouchEnd={release}
          // Soft fade at both edges, so cards slide in and out of view.
          className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pt-2 pb-6 [mask-image:linear-gradient(to_right,transparent,#000_4%,#000_96%,transparent)]"
        >
          {products ? (
            <>
              {products.map((p, i) => (
                <div key={p.id} className="w-40 shrink-0 sm:w-52"><ProductCard product={p} index={i} /></div>
              ))}
              {/* The copy that makes the loop seamless. It can be tapped like the
                  originals, but screen readers and the Tab key skip it. */}
              {products.map((p, i) => (
                <div key={`copy-${p.id}`} ref={i === 0 ? secondSetRef : undefined} aria-hidden="true" className="w-40 shrink-0 sm:w-52">
                  <ProductCard product={p} skipFocus />
                </div>
              ))}
            </>
          ) : (
            Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton aspect-[3/5] w-40 shrink-0 rounded-2xl sm:w-52" />)
          )}
        </div>
      )}
    </section>
  )
}
