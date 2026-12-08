import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ProductSummary } from './types'

// Wishlist: games saved for later, kept in the browser (localStorage) like
// the cart, so it works without an account but stays on one device.
// The product data saved is a snapshot; prices may have changed since.

type Wishlist = {
  items: ProductSummary[]
  has: (slug: string) => boolean
  toggle: (product: ProductSummary) => void
  remove: (slug: string) => void
}

const STORAGE_KEY = 'wishlist'
const WishlistContext = createContext<Wishlist | null>(null)

function load(): ProductSummary[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ProductSummary[]>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const wishlist: Wishlist = {
    items,
    has: (slug) => items.some((p) => p.slug === slug),
    toggle(product) {
      setItems((current) =>
        current.some((p) => p.slug === product.slug)
          ? current.filter((p) => p.slug !== product.slug)
          : [product, ...current], // newest first
      )
    },
    remove(slug) {
      setItems((current) => current.filter((p) => p.slug !== slug))
    },
  }

  return <WishlistContext value={wishlist}>{children}</WishlistContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist(): Wishlist {
  const wishlist = useContext(WishlistContext)
  if (!wishlist) throw new Error('useWishlist must be used inside <WishlistProvider>')
  return wishlist
}
