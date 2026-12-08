import type { ProductSummary } from './types'

// Recently viewed games, kept in the browser (localStorage), newest first.
// The product page records each visit; the homepage and account page show them.

const STORAGE_KEY = 'recently-viewed'
const MAX = 10

export function getRecent(): ProductSummary[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function addRecent(product: ProductSummary): void {
  // Keep only the card fields (not the description or offers).
  const { id, slug, title, platform, region, type, cover_url, release_date, price_cents, old_price_cents } = product
  const entry = { id, slug, title, platform, region, type, cover_url, release_date, price_cents, old_price_cents }
  const list = [entry, ...getRecent().filter((p) => p.slug !== slug)].slice(0, MAX)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export function clearRecent(): void {
  localStorage.removeItem(STORAGE_KEY)
}
