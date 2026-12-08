import type { MouseEvent } from 'react'
import { useWishlist } from '../lib/wishlist'
import type { ProductSummary } from '../lib/types'

// Heart that adds a product to the wishlist or removes it. It sits inside
// product cards (which are links), so a click must not also open the product.
export default function HeartButton({ product, className = '', tabIndex }: { product: ProductSummary; className?: string; tabIndex?: number }) {
  const wishlist = useWishlist()
  const saved = wishlist.has(product.slug)

  function toggle(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    wishlist.toggle(product)
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={saved} tabIndex={tabIndex}
      aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
      className={`grid size-9 place-items-center rounded-full ring-1 backdrop-blur-md transition duration-200 active:scale-75 ${
        saved ? 'bg-pink/90 text-white ring-pink shadow-lg shadow-pink/40' : 'bg-black/45 text-white ring-white/20 hover:bg-black/65'
      } ${className}`}>
      {/* Keyed by state, so the heart pops each time it changes. */}
      <svg key={String(saved)} aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] animate-scale-in"
        fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.1 4.5 6.7 4.5c2 0 3.4 1.1 4.3 2.4.9-1.3 2.3-2.4 4.3-2.4 3.6 0 5.5 3.7 3.9 6.9C19 15.6 12 20 12 20Z" />
      </svg>
    </button>
  )
}
