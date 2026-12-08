import type { FormEvent, ReactNode } from 'react'
import { typeLabel } from '../../lib/format'
import type { ProductFilters } from '../../lib/types'

// The store's filters, shown as pill buttons that apply with one click.
// Used in the desktop sidebar and in the phone's bottom sheet (StorePage).
// It only reads and writes URL parameters through `values` and `update`.

const PLATFORM_COLORS: Record<string, string> = { Steam: '#66c0f4', PSN: '#2e8bff', Xbox: '#3dd54a', Nintendo: '#ff3b3b' }
// Line icons (24x24, drawn with the text colour), one per type and region.
const ICONS: Record<string, ReactNode> = {
  game: <><rect x="2" y="6" width="20" height="12" rx="6" /><path d="M7 10v4M5 12h4" /><circle cx="15.5" cy="11" r=".8" fill="currentColor" /><circle cx="17.5" cy="13.5" r=".8" fill="currentColor" /></>,
  dlc: <><path d="M12 3 3 7.5l9 4.5 9-4.5L12 3Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></>,
  gift_card: <><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M12 8v13M3 12h18" /><path d="M12 8c-2-3.5-6-3.5-6-1s4 1 6 1c2 0 6 1.5 6-1s-4-2.5-6 1Z" /></>,
  subscription: <><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" /><path d="M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" /><path d="M20 20v-4h-4" /></>,
  Global: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" /></>,
  EU: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
}

function Icon({ name }: { name: string }) {
  if (!ICONS[name]) return null
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 opacity-80" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  )
}

// Quick price ranges: [label, min, max] in euros ('' = no limit).
const PRICE_PRESETS = [
  ['Under €20', '', '20'],
  ['€20 – €40', '20', '40'],
  ['€40+', '40', ''],
] as const

type Props = {
  filters: ProductFilters | null
  values: Record<'type' | 'platform' | 'region' | 'min_price' | 'max_price', string>
  update: (changes: Record<string, string>) => void
  onReset: () => void
  activeCount: number
}

export default function FilterPanel({ filters, values, update, onReset, activeCount }: Props) {
  // Clicking the selected pill again turns that filter off.
  const toggle = (key: string, value: string) => update({ [key]: values[key as keyof typeof values] === value ? '' : value })

  function applyPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    update({ min_price: String(form.get('min_price') ?? ''), max_price: String(form.get('max_price') ?? '') })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
          Filters
          {activeCount > 0 && (
            <span className="grid h-5 min-w-5 animate-scale-in place-items-center rounded-full bg-accent px-1.5 text-[11px] font-black text-black">{activeCount}</span>
          )}
        </h2>
        {activeCount > 0 && (
          <button type="button" onClick={onReset} className="text-xs font-bold text-white/50 transition hover:text-accent">Reset</button>
        )}
      </div>

      {!filters ? (
        <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}</div>
      ) : (
        <>
          <Group title="Type">
            {filters.types.map((type) => (
              <Pill key={type} active={values.type === type} onClick={() => toggle('type', type)}>
                <Icon name={type} />{typeLabel(type)}
              </Pill>
            ))}
          </Group>
          <Group title="Platform">
            {filters.platforms.map((platform) => (
              <Pill key={platform} active={values.platform === platform} onClick={() => toggle('platform', platform)}>
                <span className="size-2 rounded-full" style={{ background: PLATFORM_COLORS[platform] ?? '#fff' }} />{platform}
              </Pill>
            ))}
          </Group>
          <Group title="Region">
            {filters.regions.map((region) => (
              <Pill key={region} active={values.region === region} onClick={() => toggle('region', region)}>
                <Icon name={region} />{region}
              </Pill>
            ))}
          </Group>
        </>
      )}

      <Group title="Price">
        {PRICE_PRESETS.map(([label, min, max]) => {
          const active = values.min_price === min && values.max_price === max
          return (
            <Pill key={label} active={active} onClick={() => update(active ? { min_price: '', max_price: '' } : { min_price: min, max_price: max })}>
              {label}
            </Pill>
          )
        })}
        {/* Own range. Keyed by the values so the fields refill after a preset or reset. */}
        <form key={`${values.min_price}-${values.max_price}`} onSubmit={applyPrice} className="mt-1 flex w-full items-center gap-2">
          <EuroInput name="min_price" placeholder="Min" defaultValue={values.min_price} />
          <span className="text-white/30">–</span>
          <EuroInput name="max_price" placeholder="Max" defaultValue={values.max_price} />
          <button aria-label="Apply price range"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 transition hover:bg-accent hover:text-black active:scale-90">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </form>
      </Group>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    // min-w-0: a <fieldset> is at least as wide as its content by default,
    // which pushed the price row out of the panel.
    <fieldset className="min-w-0">
      <legend className="mb-2.5 text-[11px] font-bold tracking-[0.15em] text-white/40 uppercase">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition duration-200 active:scale-95 ${
        active
          ? 'bg-accent text-black shadow-lg shadow-accent/25 ring-accent'
          : 'bg-white/[0.04] text-white/75 ring-white/10 hover:bg-white/10 hover:text-white hover:ring-white/25'
      }`}>
      {children}
    </button>
  )
}

function EuroInput({ name, placeholder, defaultValue }: { name: string; placeholder: string; defaultValue: string }) {
  return (
    <label className="relative min-w-0 flex-1">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-white/40">€</span>
      <input name={name} type="number" min="0" step="0.01" inputMode="decimal" placeholder={placeholder} defaultValue={defaultValue}
        aria-label={`${placeholder} price in euros`}
        className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-2 pl-7 text-sm text-white transition placeholder:text-white/30 hover:border-white/25 focus:border-accent/60 focus:bg-white/10 focus:outline-none" />
    </label>
  )
}
