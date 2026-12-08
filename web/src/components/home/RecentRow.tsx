import { useState } from 'react'
import { clearRecent, getRecent } from '../../lib/recent'
import { useReveal } from '../../lib/useReveal'
import ProductCard from '../ProductCard'

// "Recently viewed": games this browser opened lately (lib/recent.ts).
// Personal to the visitor, so it comes from the browser, not a backend block;
// it shows nothing until you have viewed a game.
export default function RecentRow({ exclude }: { exclude?: string }) {
  const [items, setItems] = useState(getRecent)
  const ref = useReveal<HTMLElement>()
  const shown = items.filter((p) => p.slug !== exclude)

  if (shown.length === 0) return null

  return (
    <section ref={ref} className="reveal">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight md:text-3xl">
          <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-sky-400 to-violet" />
          Recently viewed
        </h2>
        <button type="button" onClick={() => { clearRecent(); setItems([]) }}
          className="text-sm font-semibold text-white/40 transition hover:text-white">Clear</button>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6">
        {shown.map((p, i) => (
          <div key={p.slug} className="w-36 shrink-0 snap-start sm:w-44">
            <ProductCard product={p} index={i} />
          </div>
        ))}
      </div>
    </section>
  )
}
