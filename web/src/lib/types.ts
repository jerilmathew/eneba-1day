// Shapes of the API's JSON responses.

export type ProductSummary = {
  id: number
  slug: string
  title: string
  platform: string
  region: string
  type: string
  cover_url: string | null
  release_date: string | null
  price_cents: number | null // null = out of stock
  old_price_cents: number | null // set = the cheapest offer is a deal
}

export type ProductPage = {
  items: ProductSummary[]
  page: number
  per_page: number
  total: number
  total_pages: number
}

export type ProductFilters = {
  platforms: string[]
  regions: string[]
  types: string[]
  min_price_cents: number | null
  max_price_cents: number | null
}

export type Offer = {
  id: number
  seller: string
  seller_rating: number
  price_cents: number
  old_price_cents: number | null
  stock: number // unsold keys
}

export type ProductDetail = ProductSummary & {
  description: string
  offers: Offer[]
}

export type Suggestion = {
  slug: string
  title: string
  platform: string
  cover_url: string | null
  price_cents: number | null
}

export type HomeBlock = {
  type: string // banner, bestsellers or deals
  title: string
  source: string // API path the block loads its content from
}

export type Banner = {
  id: number
  title: string
  subtitle: string | null
  image_url: string | null
  link: string
}

export type OrderStatus = 'pending' | 'paid' | 'failed'

export type OrderItem = {
  id: number
  offer_id: number
  quantity: number
  unit_price_cents: number
  slug: string
  title: string
  platform: string
  region: string
  cover_url: string | null
  seller: string
  keys: string[] // filled once the order is paid
}

export type Order = {
  id: number
  status: OrderStatus
  total_cents: number
  created_at: string
  items: OrderItem[]
}

export type OrderSummary = {
  id: number
  status: OrderStatus
  total_cents: number
  created_at: string
  key_count: number
  line_count: number
  first_title: string
  first_slug: string
  first_cover_url: string | null
  covers: (string | null)[] // up to three item covers
}
