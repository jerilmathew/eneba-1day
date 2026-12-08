import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

// The cart lives in the browser (localStorage), so it survives a reload but
// stays on one device. Each line is one seller's offer for one product.
export type CartItem = {
  offer_id: number
  slug: string
  title: string
  cover_url: string | null
  platform: string
  seller: string
  unit_price_cents: number // price when added; the server re-checks it at checkout
  old_price_cents?: number | null // the offer's undiscounted price, to show the saving
  stock: number // keys the seller had when added; caps the quantity
  quantity: number
}

type Cart = {
  items: CartItem[]
  count: number // total keys in the cart
  totalCents: number
  add: (item: Omit<CartItem, 'quantity'>) => void
  setQuantity: (offerId: number, quantity: number) => void
  remove: (offerId: number) => void
  restore: (item: CartItem) => void // puts a removed line back (Undo)
  clear: () => void
}

const STORAGE_KEY = 'cart'
const CartContext = createContext<Cart | null>(null)

function load(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const cart: Cart = {
    items,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
    totalCents: items.reduce((sum, i) => sum + i.quantity * i.unit_price_cents, 0),
    add(item) {
      setItems((current) => {
        const existing = current.find((i) => i.offer_id === item.offer_id)
        if (existing) {
          return current.map((i) => (i.offer_id === item.offer_id ? { ...i, quantity: Math.min(i.quantity + 1, item.stock) } : i))
        }
        return [...current, { ...item, quantity: 1 }]
      })
    },
    setQuantity(offerId, quantity) {
      setItems((current) =>
        current.map((i) => (i.offer_id === offerId ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock)) } : i)),
      )
    },
    remove(offerId) {
      setItems((current) => current.filter((i) => i.offer_id !== offerId))
    },
    restore(item) {
      setItems((current) => (current.some((i) => i.offer_id === item.offer_id) ? current : [...current, item]))
    },
    clear() {
      setItems([])
    },
  }

  return <CartContext value={cart}>{children}</CartContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): Cart {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart must be used inside <CartProvider>')
  return cart
}
