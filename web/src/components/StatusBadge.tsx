import type { OrderStatus } from '../lib/types'

const STYLES: Record<OrderStatus, [string, string]> = {
  paid: ['Paid', 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30'],
  pending: ['Pending', 'bg-amber-400/15 text-amber-300 ring-amber-400/30'],
  failed: ['Failed', 'bg-red-400/15 text-red-300 ring-red-400/30'],
}

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const [label, style] = STYLES[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${style}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}
