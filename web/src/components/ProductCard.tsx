import { Link } from 'react-router'
import type { ProductSummary } from '../lib/types'
import { discountPercent, formatPrice } from '../lib/format'
import Cover from './Cover'

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { slug, title, platform, region, cover_url, price_cents, old_price_cents } = product

  return (
    <Link
      to={`/product/${slug}`}
      className="group flex flex-col overflow-hidden rounded-lg bg-[#2a1f4d] transition hover:-translate-y-0.5 hover:bg-[#33275c]"
    >
      <div className="relative">
        <Cover slug={slug} title={title} coverUrl={cover_url} className="aspect-[3/4] w-full" />
        {price_cents !== null && old_price_cents !== null && (
          <span className="absolute top-2 left-2 rounded bg-[#FFC700] px-1.5 py-0.5 text-xs font-bold text-black">
            -{discountPercent(price_cents, old_price_cents)}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold">{title}</h3>
        <p className="text-xs text-white/60">
          {platform} · {region}
        </p>
        <div className="mt-auto pt-2">
          {price_cents === null ? (
            <span className="text-sm text-white/50">Out of stock</span>
          ) : (
            <>
              {old_price_cents !== null && (
                <span className="mr-2 text-xs text-white/50 line-through">{formatPrice(old_price_cents)}</span>
              )}
              <span className="text-lg font-bold">{formatPrice(price_cents)}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  )
}
