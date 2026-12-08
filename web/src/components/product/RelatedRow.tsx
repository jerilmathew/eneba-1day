import { useApi } from '../../lib/useApi'
import { useReveal } from '../../lib/useReveal'
import type { ProductPage } from '../../lib/types'
import ProductCard from '../ProductCard'

// "More on <platform>": other products on the same platform, newest first,
// from the same store endpoint the store page uses.
export default function RelatedRow({ platform, excludeSlug }: { platform: string; excludeSlug: string }) {
  const { data } = useApi<ProductPage>(`/api/products?platform=${encodeURIComponent(platform)}&sort=newest`)
  const ref = useReveal<HTMLElement>()
  const products = data?.items.filter((p) => p.slug !== excludeSlug).slice(0, 8) ?? []

  return (
    <section ref={ref} className="reveal mt-16">
      <h2 className="mb-4 flex items-center gap-3 text-2xl font-black tracking-tight md:text-3xl">
        <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-accent to-pink" />
        More on {platform}
      </h2>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6">
        {(data ? products : Array.from({ length: 5 }, () => null)).map((p, i) => (
          <div key={p?.id ?? i} className="w-40 shrink-0 snap-start sm:w-48">
            {p ? <ProductCard product={p} index={i} /> : <div className="skeleton aspect-[3/5] rounded-2xl" />}
          </div>
        ))}
      </div>
    </section>
  )
}
