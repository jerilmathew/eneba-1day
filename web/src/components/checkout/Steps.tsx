const STEPS = ['Cart', 'Checkout', 'Your keys']

// Progress bar for the purchase: Cart → Checkout → Your keys.
// `current` is the step you are on (0, 1 or 2); earlier steps show a tick.
export default function Steps({ current }: { current: number }) {
  return (
    <ol aria-label="Purchase steps" className="flex items-center gap-2 text-xs font-bold sm:text-sm">
      {STEPS.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span className={`grid size-7 place-items-center rounded-full ring-1 transition ${
              done ? 'bg-emerald-400 text-black ring-emerald-400' : active ? 'bg-accent text-black ring-accent shadow-lg shadow-accent/30' : 'bg-white/5 text-white/40 ring-white/10'
            }`}>
              {done ? '✓' : i + 1}
            </span>
            <span className={active ? 'text-white' : done ? 'text-white/70' : 'text-white/35'}>{label}</span>
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="mx-1 h-px w-6 overflow-hidden rounded bg-white/10 sm:w-12">
                <span className={`block h-full bg-emerald-400 transition-all duration-500 ${done ? 'w-full' : 'w-0'}`} />
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
