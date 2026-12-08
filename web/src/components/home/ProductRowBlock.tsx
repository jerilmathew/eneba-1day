import { useRef } from 'react'
import { useApi } from '../../lib/useApi'
import { useReveal } from '../../lib/useReveal'
import type { ProductSummary } from '../../lib/types'
import ProductCard from '../ProductCard'

// A titled, horizontally scrolling row of product cards, used for both
// "deals" and "bestsellers": the block only differs in which endpoint
// (source) it loads. Swipe on touch screens; arrow buttons on desktop.
export default function ProductRowBlock({ title, source }: { title: string; source: string }) {
  const { data: products, error } = useApi<ProductSummary[]>(source)
  const sectionRef = useReveal<HTMLElement>()
  const rowRef = useRef<HTMLDivElement>(null)

  function scroll(direction: 1 | -1) {
    const row = rowRef.current
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <section ref={sectionRef} className="reveal">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight md:text-3xl">
          <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-accent to-pink" />
          {title}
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
        // Negative margin + padding lets cards scroll to the screen edge while
        // still lining up with the page content.
        <div ref={rowRef} className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6">
          {(products ?? Array.from({ length: 6 }, () => null)).map((p, i) => (
            <div key={p?.id ?? i} className="w-40 shrink-0 snap-start sm:w-52">
              {p ? <ProductCard product={p} index={i} /> : <div className="skeleton aspect-[3/5] rounded-2xl" />}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
