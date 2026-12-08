import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../lib/api'
import { discountPercent, formatPrice, typeLabel } from '../lib/format'
import type { ProductDetail } from '../lib/types'
import Cover from '../components/Cover'

// One product: cover, details and the table of seller offers (cheapest first).
// The Add to cart button arrives with the cart in hours 7–8.
export default function ProductPage() {
  const { slug = '' } = useParams()
  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false // ignore a slow response after navigating to another product
    api<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (cancelled) return
        setProduct(data)
        setError(null)
        setLoadedSlug(slug)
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

  if (loadedSlug !== slug) {
    return <p className="mx-auto max-w-6xl px-4 py-10 text-white/60">Loading… the first request can take about 30 seconds while the API wakes up.</p>
  }
  if (error || !product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-white/70">{error ?? 'Product not found'}.</p>
        <Link to="/store" className="mt-4 inline-block text-[#FFC700] hover:underline">Back to the store</Link>
      </div>
    )
  }

  const { title, description, platform, region, type, release_date, cover_url, price_cents, old_price_cents, offers } = product

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link to="/store" className="text-sm text-white/60 hover:text-white">← Store</Link>

      <div className="mt-4 grid gap-8 md:grid-cols-[280px_1fr]">
        <Cover slug={product.slug} title={title} coverUrl={cover_url} className="mx-auto aspect-[3/4] w-48 rounded-lg md:w-full" />

        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            {[platform, region, typeLabel(type)].map((tag) => (
              <span key={tag} className="rounded bg-white/10 px-2 py-1">{tag}</span>
            ))}
          </div>
          {release_date && <p className="mt-3 text-sm text-white/60">Released {new Date(release_date).toLocaleDateString('en-IE', { dateStyle: 'long' })}</p>}
          <p className="mt-4 max-w-prose text-white/80">{description}</p>

          <div className="mt-6">
            {price_cents === null ? (
              <span className="text-white/50">Out of stock</span>
            ) : (
              <p className="flex items-baseline gap-3">
                <span className="text-sm text-white/60">From</span>
                <span className="text-3xl font-bold">{formatPrice(price_cents)}</span>
                {old_price_cents !== null && (
                  <>
                    <span className="text-white/50 line-through">{formatPrice(old_price_cents)}</span>
                    <span className="rounded bg-[#FFC700] px-1.5 py-0.5 text-xs font-bold text-black">
                      -{discountPercent(price_cents, old_price_cents)}%
                    </span>
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </div>

      <h2 className="mt-10 mb-3 text-xl font-bold">Offers ({offers.length})</h2>
      <div className="overflow-x-auto rounded-lg bg-[#2a1f4d]">
        <table className="w-full text-left text-sm">
          <thead className="text-white/60">
            <tr>
              <th className="px-3 py-3 sm:px-4 font-semibold">Seller</th>
              <th className="px-3 py-3 sm:px-4 font-semibold">Rating</th>
              <th className="px-3 py-3 sm:px-4 font-semibold">Stock</th>
              <th className="px-3 py-3 sm:px-4 text-right font-semibold">Price</th>
            </tr>
          </thead>
          <tbody>
            {offers.map((offer) => (
              <tr key={offer.id} className="border-t border-white/10">
                <td className="px-3 py-3 sm:px-4 font-semibold">{offer.seller}</td>
                <td className="px-3 py-3 sm:px-4">★ {offer.seller_rating.toFixed(1)}</td>
                <td className="px-3 py-3 whitespace-nowrap sm:px-4">{offer.stock > 0 ? `${offer.stock} keys` : <span className="text-white/50">Sold out</span>}</td>
                <td className="px-3 py-3 sm:px-4 text-right whitespace-nowrap">
                  {offer.old_price_cents !== null && (
                    <span className="mr-2 text-xs text-white/50 line-through">{formatPrice(offer.old_price_cents)}</span>
                  )}
                  <span className="font-bold">{formatPrice(offer.price_cents)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
