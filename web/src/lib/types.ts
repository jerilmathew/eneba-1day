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
  price_cents: number | null
}
