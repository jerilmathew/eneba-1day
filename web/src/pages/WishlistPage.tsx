import { Link } from 'react-router'
import { useWishlist } from '../lib/wishlist'
import ProductCard from '../components/ProductCard'

// Saved games (wishlist). The heart on each card removes it again.
export default function WishlistPage() {
  const { items } = useWishlist()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="text-xs font-bold tracking-[0.2em] text-pink uppercase">Saved for later</p>
      <h1 className="mt-1 text-3xl font-black tracking-tight md:text-4xl">
        Wishlist <span className="text-lg font-semibold text-white/40">{items.length} {items.length === 1 ? 'game' : 'games'}</span>
      </h1>

      {items.length === 0 ? (
        <div className="mx-auto max-w-md animate-fade-up py-16 text-center">
          <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-pink/40 to-violet/40 ring-1 ring-white/15">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.1 4.5 6.7 4.5c2 0 3.4 1.1 4.3 2.4.9-1.3 2.3-2.4 4.3-2.4 3.6 0 5.5 3.7 3.9 6.9C19 15.6 12 20 12 20Z" />
            </svg>
          </div>
          <h2 className="mt-6 text-2xl font-black">Nothing saved yet</h2>
          <p className="mt-2 text-white/60">Tap the heart on any game to keep it here for later.</p>
          <Link to="/store" className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-black text-black shadow-lg shadow-accent/25">
            Browse the store <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
        </div>
      )}
    </div>
  )
}
