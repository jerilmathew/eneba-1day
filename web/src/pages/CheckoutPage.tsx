import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useCart } from '../lib/cart'
import { formatPrice } from '../lib/format'
import type { Order } from '../lib/types'
import { useTilt } from '../lib/useTilt'
import Cover from '../components/Cover'
import Steps from '../components/checkout/Steps'

// Simulated payment: the card picks the outcome. No real money moves.
const TEST_CARDS = [
  { number: '4242 4242 4242 4242', outcome: 'Payment succeeds', detail: 'Keys are delivered straight away', tone: 'from-[#6d28d9] via-[#9333ea] to-[#db2777]', dot: 'bg-emerald-400' },
  { number: '4000 0000 0000 0002', outcome: 'Card declined', detail: 'The bank refuses the payment', tone: 'from-[#334155] via-[#1e293b] to-[#0f172a]', dot: 'bg-red-400' },
  { number: '4000 0000 0000 9995', outcome: 'Insufficient funds', detail: 'Not enough money on the card', tone: 'from-[#b45309] via-[#c2410c] to-[#9f1239]', dot: 'bg-amber-400' },
]

type Stage = 'idle' | 'ordering' | 'paying' | 'delivering'

// Checkout (signed-in only, see App.tsx). Paying = create the order (the
// server checks stock and prices), then pay it. On success the cart empties and
// the order page shows the keys. A declined card marks that order failed;
// paying again starts a new order.
export default function CheckoutPage() {
  const cart = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [cardIndex, setCardIndex] = useState(0)
  const [stage, setStage] = useState<Stage>('idle')
  const [error, setError] = useState<string | null>(null)
  const [shake, setShake] = useState(0) // bumps to replay the shake on each error
  const card = TEST_CARDS[cardIndex]

  if (cart.items.length === 0 && stage === 'idle') {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl font-black">Nothing to pay for</h1>
        <p className="mt-2 text-white/60">Your cart is empty.</p>
        <Link to="/store" className="mt-6 inline-block rounded-full bg-accent px-6 py-3 font-black text-black">Browse the store</Link>
      </div>
    )
  }

  async function pay() {
    setError(null)
    try {
      setStage('ordering')
      const order = await post<Order>('/api/orders', {
        items: cart.items.map((i) => ({ offer_id: i.offer_id, quantity: i.quantity })),
      })
      setStage('paying')
      await post<Order>(`/api/orders/${order.id}/pay`, { card: card.number })
      setStage('delivering')
      await new Promise((resolve) => setTimeout(resolve, 600)) // let the last step show
      cart.clear()
      navigate(`/orders/${order.id}`, { state: { justPaid: true } })
    } catch (e) {
      setError((e as Error).message)
      setShake((n) => n + 1)
      setStage('idle')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Steps current={1} />
      <h1 className="mt-6 text-3xl font-black tracking-tight md:text-4xl">Checkout</h1>
      <p className="mt-1 text-sm text-white/50">Keys are sent to your account ({user?.email}) and saved in My orders.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="rounded-3xl bg-panel/70 p-5 ring-1 ring-white/5 backdrop-blur sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black">Payment</h2>
            <span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/25">Test mode · no real money</span>
          </div>

          <div className="mt-6 grid items-center gap-8 md:grid-cols-[1fr_1fr]">
            <CardPreview number={card.number} tone={card.tone} name={user?.name ?? ''} />

            <div role="radiogroup" aria-label="Test card" className="space-y-2.5">
              {TEST_CARDS.map((c, i) => {
                const selected = i === cardIndex
                return (
                  <button key={c.number} type="button" role="radio" aria-checked={selected} onClick={() => setCardIndex(i)}
                    className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition duration-200 ${
                      selected ? 'bg-white/10 ring-accent/70' : 'bg-white/[0.03] ring-white/10 hover:bg-white/[0.07]'
                    }`}>
                    <span className={`grid size-5 shrink-0 place-items-center rounded-full ring-2 transition ${selected ? 'ring-accent' : 'ring-white/25'}`}>
                      {selected && <span className="size-2.5 animate-scale-in rounded-full bg-accent" />}
                    </span>
                    <span className={`h-7 w-11 shrink-0 rounded-md bg-gradient-to-br ${c.tone} ring-1 ring-white/20`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <span className={`size-1.5 rounded-full ${c.dot}`} />{c.outcome}
                      </span>
                      <span className="block truncate text-xs text-white/45"><span className="font-mono">•••• {c.number.slice(-4)}</span> · {c.detail}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div key={shake} className={`rounded-3xl bg-panel/80 p-6 ring-1 ring-white/10 backdrop-blur-xl ${shake ? 'animate-[shake_0.4s_ease-in-out]' : ''}`}>
            <h2 className="text-lg font-black">Your order</h2>
            <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <li key={item.offer_id} className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <Cover slug={item.slug} title={item.title} coverUrl={item.cover_url} className="aspect-[3/4] w-12 rounded-lg" />
                    {item.quantity > 1 && (
                      <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-accent text-[10px] font-black text-black">{item.quantity}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-white/45">{item.platform} · {item.seller}</p>
                  </div>
                  <p className="text-sm font-bold tabular-nums">{formatPrice(item.unit_price_cents * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
              <span className="font-bold">Total</span>
              <span className="text-3xl font-black tracking-tight">{formatPrice(cart.totalCents)}</span>
            </div>
            {error && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200 ring-1 ring-red-500/30">
                <span aria-hidden="true">⚠</span>
                <span><span className="font-bold">{error}.</span> No money was taken. Pick another card and try again.</span>
              </p>
            )}
            <button type="button" onClick={pay} disabled={stage !== 'idle'}
              className="group mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 text-lg font-black text-black shadow-lg shadow-accent/25 transition hover:shadow-accent/50 active:scale-[0.98] disabled:opacity-70">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              Pay {formatPrice(cart.totalCents)}
            </button>
            <Link to="/cart" className="mt-3 block text-center text-sm font-semibold text-white/45 transition hover:text-white">← Back to cart</Link>
          </div>
        </aside>
      </div>

      {stage !== 'idle' && <PaymentProgress stage={stage} />}
    </div>
  )
}

/** The selected test card, drawn large; it tilts towards the mouse. */
function CardPreview({ number, tone, name }: { number: string; tone: string; name: string }) {
  const tilt = useTilt<HTMLDivElement>(14)
  return (
    <div className="mx-auto w-full max-w-sm" onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
      <div ref={tilt.ref}
        style={{ transform: 'perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))' }}
        className={`relative aspect-[1.586] overflow-hidden rounded-2xl bg-gradient-to-br p-5 shadow-2xl shadow-black/50 ring-1 ring-white/20 transition-[transform,background] duration-500 ease-out ${tone}`}>
        <span aria-hidden="true" className="absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute -bottom-20 -left-10 size-48 rounded-full bg-black/15" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(circle at var(--mx, 30%) var(--my, 20%), rgb(255 255 255 / 0.25), transparent 45%)' }} />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="h-8 w-11 rounded-md bg-gradient-to-br from-yellow-100 via-yellow-300 to-yellow-600 ring-1 ring-black/10" />
            <span className="text-lg font-black tracking-tight italic">VISA</span>
          </div>
          {/* Keyed by the number, so the digits fade in when the card changes. */}
          <p key={number} className="animate-fade-in font-mono text-lg tracking-[0.15em] drop-shadow sm:text-xl">{number}</p>
          <div className="flex items-end justify-between text-[10px] tracking-widest uppercase">
            <div>
              <p className="text-white/60">Card holder</p>
              <p className="mt-0.5 max-w-44 truncate text-sm font-bold tracking-wider">{name || 'Test buyer'}</p>
            </div>
            <div className="text-right">
              <p className="text-white/60">Expires</p>
              <p className="mt-0.5 text-sm font-bold">12/30</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Full-screen progress while paying: each step ticks off as it finishes. */
function PaymentProgress({ stage }: { stage: Stage }) {
  const steps: [Stage, string][] = [['ordering', 'Checking stock and prices'], ['paying', 'Authorising payment'], ['delivering', 'Delivering your keys']]
  const currentIndex = steps.findIndex(([s]) => s === stage)
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-ink/80 px-4 backdrop-blur-md">
      <div className="w-full max-w-sm animate-scale-in rounded-3xl bg-panel p-7 shadow-2xl ring-1 ring-white/10">
        <div className="mx-auto grid size-16 place-items-center">
          <span className="size-14 animate-spin rounded-full border-4 border-white/10 border-t-accent" />
        </div>
        <p className="mt-4 text-center text-lg font-black">Processing payment…</p>
        <ul className="mt-6 space-y-3">
          {steps.map(([key, label], i) => {
            const done = i < currentIndex
            const active = i === currentIndex
            return (
              <li key={key} className={`flex items-center gap-3 text-sm transition ${done || active ? 'text-white' : 'text-white/35'}`}>
                <span className={`grid size-6 place-items-center rounded-full text-xs font-black ${
                  done ? 'bg-emerald-400 text-black' : active ? 'bg-accent/20 text-accent ring-1 ring-accent/50' : 'bg-white/5 ring-1 ring-white/10'
                }`}>
                  {done ? '✓' : active ? <span className="size-2 animate-pulse rounded-full bg-accent" /> : i + 1}
                </span>
                {label}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
