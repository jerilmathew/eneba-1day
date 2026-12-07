const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })

/** 4319 -> "€43.19" */
export function formatPrice(cents: number): string {
  return euros.format(cents / 100)
}

/** Discount from the old price, e.g. 28 for -28%. */
export function discountPercent(priceCents: number, oldPriceCents: number): number {
  return Math.round((1 - priceCents / oldPriceCents) * 100)
}

const typeLabels: Record<string, string> = {
  game: 'Game',
  dlc: 'DLC',
  subscription: 'Subscription',
  gift_card: 'Gift card',
}

export function typeLabel(type: string): string {
  return typeLabels[type] ?? type
}
