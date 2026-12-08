import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api, cached } from '../lib/api'
import { typeLabel } from '../lib/format'
import type { ProductFilters, ProductPage } from '../lib/types'
import ProductCard from '../components/ProductCard'
import FilterPanel from '../components/store/FilterPanel'

const SORTS = [
  ['name', 'Name A–Z'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['newest', 'Newest'],
] as const

// The store: product grid, filter sidebar, sort and pagination.
// All filters live in the URL (?platform=Steam&sort=price_asc&page=2), so a
// filtered view can be bookmarked or shared, and Back works as expected.
// /search?q=... is this same page with the search text set.
export default function StorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  // Start from remembered answers (lib/api.ts), so going Back shows the grid at once.
  const [filters, setFilters] = useState<ProductFilters | null>(() => cached<ProductFilters>('/api/products/filters') ?? null)
  const [result, setResult] = useState<ProductPage | null>(() => cached<ProductPage>(`/api/products?${searchParams.toString()}`) ?? null)
  const [error, setError] = useState<string | null>(null)
  const [loadedQuery, setLoadedQuery] = useState<string | null>(() => (result === null ? null : searchParams.toString())) // query of the last finished request
  const [sheetOpen, setSheetOpen] = useState(false) // phone: filters bottom sheet

  useEffect(() => {
    api<ProductFilters>('/api/products/filters').then(setFilters).catch(() => setFilters(null))
  }, [])

  const queryString = searchParams.toString()
  const loading = loadedQuery !== queryString

  useEffect(() => {
    let cancelled = false // ignore a slow response if the filters changed meanwhile
    api<ProductPage>(`/api/products?${queryString}`)
      .then((data) => {
        if (cancelled) return
        setResult(data)
        setError(null)
        setLoadedQuery(queryString)
      })
      .catch((e: Error) => {
        if (cancelled) return
        setError(e.message)
        setLoadedQuery(queryString)
      })
    return () => {
      cancelled = true
    }
  }, [queryString])

  /** Sets (or clears) URL parameters. Any filter change goes back to page 1. */
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setSearchParams(next)
  }

  // Escape closes the phone's filter sheet.
  useEffect(() => {
    if (!sheetOpen) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [sheetOpen])

  const page = result?.page ?? 1
  const q = searchParams.get('q') ?? ''
  const values = {
    type: searchParams.get('type') ?? '',
    platform: searchParams.get('platform') ?? '',
    region: searchParams.get('region') ?? '',
    min_price: searchParams.get('min_price') ?? '',
    max_price: searchParams.get('max_price') ?? '',
  }
  const resetFilters = () => setSearchParams(q ? { q } : {}) // keeps the search text

  // Active filters as removable chips above the results.
  const chips: [string, string, Record<string, string>][] = []
  if (values.type) chips.push(['type', typeLabel(values.type), { type: '' }])
  if (values.platform) chips.push(['platform', values.platform, { platform: '' }])
  if (values.region) chips.push(['region', values.region, { region: '' }])
  if (values.min_price || values.max_price) {
    const label = values.min_price && values.max_price ? `€${values.min_price} – €${values.max_price}`
      : values.min_price ? `From €${values.min_price}` : `Up to €${values.max_price}`
    chips.push(['price', label, { min_price: '', max_price: '' }])
  }

  const panel = <FilterPanel filters={filters} values={values} update={update} onReset={resetFilters} activeCount={chips.length} />

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[250px_1fr]">
      {/* Desktop: sidebar that stays in view. */}
      <aside className="hidden h-fit rounded-3xl bg-panel/60 p-5 ring-1 ring-white/[0.06] backdrop-blur md:sticky md:top-20 md:block">
        {panel}
      </aside>

      {/* Phone: the same filters in a sheet that slides up from the bottom. */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" onClick={() => setSheetOpen(false)} className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm" />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] animate-[sheet-up_0.3s_cubic-bezier(0.2,0.8,0.2,1)_both] overflow-y-auto rounded-t-3xl bg-panel p-5 pb-6 ring-1 ring-white/10">
            <span aria-hidden="true" className="mx-auto mb-4 block h-1.5 w-10 rounded-full bg-white/20" />
            {panel}
            <button type="button" onClick={() => setSheetOpen(false)}
              className="sticky bottom-0 mt-6 w-full rounded-2xl bg-accent py-3.5 font-black text-black shadow-lg shadow-accent/25">
              Show {result?.total ?? ''} {result?.total === 1 ? 'product' : 'products'}
            </button>
          </div>
        </div>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black tracking-tight">
            {q ? `Results for “${q}”` : 'Store'}{' '}
            {result && <span className="text-base font-normal text-white/60">· {result.total} products</span>}
          </h1>
          <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSheetOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-sm font-bold ring-1 ring-white/10 transition hover:bg-white/10 md:hidden">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            Filters
            {chips.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-black text-black">{chips.length}</span>}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden whitespace-nowrap text-white/70 sm:inline">Sort by</span>
            <select value={searchParams.get('sort') ?? (q ? 'relevance' : 'name')} onChange={(e) => update({ sort: e.target.value })}
              className={`${inputClass} w-auto`}>
              {q && <option value="relevance">Best match</option>}
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {chips.map(([key, label, clear]) => (
              <button key={key} type="button" onClick={() => update(clear)} aria-label={`Remove filter ${label}`}
                className="group inline-flex animate-scale-in items-center gap-1.5 rounded-full bg-accent/10 py-1 pr-2 pl-3 text-sm font-semibold text-accent ring-1 ring-accent/30 transition hover:bg-accent/20">
                {label}
                <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-accent/20 text-[10px] transition group-hover:bg-accent group-hover:text-black">✕</span>
              </button>
            ))}
            <button type="button" onClick={resetFilters} className="text-sm font-semibold text-white/40 transition hover:text-white">Clear all</button>
          </div>
        )}

        {error ? (
          <p className="rounded-xl bg-red-500/15 p-4 text-red-200 ring-1 ring-red-500/30">Couldn't load products: {error}</p>
        ) : !result ? (
          <>
            <p className="mb-4 text-sm text-white/50">Loading products… the first request can take about 30 seconds while the API wakes up.</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton aspect-[3/5] rounded-2xl" />)}
            </div>
          </>
        ) : result.items.length === 0 ? (
          <p className="animate-fade-in rounded-2xl bg-panel/60 p-8 text-center text-white/60 ring-1 ring-white/5">{q ? `Nothing found for “${q}”. Check the spelling or try fewer words.` : 'No products match these filters.'}</p>
        ) : (
          // Keyed by the query, so the cards fade in again for each new filter or page.
          <div key={loadedQuery} className={`grid grid-cols-2 gap-4 transition-opacity sm:grid-cols-3 lg:grid-cols-4 ${loading ? 'opacity-50' : ''}`}>
            {result.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        )}

        {result && result.total_pages > 1 && (
          <nav className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Pagination">
            <PageButton disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</PageButton>
            {Array.from({ length: result.total_pages }, (_, i) => i + 1).map((n) => (
              <PageButton key={n} active={n === page} onClick={() => update({ page: String(n) })}>{n}</PageButton>
            ))}
            <PageButton disabled={page >= result.total_pages} onClick={() => update({ page: String(page + 1) })}>Next</PageButton>
          </nav>
        )}
      </section>
    </div>
  )
}

const inputClass = 'w-full rounded-lg border border-white/10 bg-panel px-2.5 py-2 text-sm text-white transition hover:border-white/25 focus:border-accent/60 focus:outline-none'

type PageButtonProps = { children: React.ReactNode; onClick: () => void; disabled?: boolean; active?: boolean }

function PageButton({ children, onClick, disabled, active }: PageButtonProps) {
  return (
    <button onClick={onClick} disabled={disabled} aria-current={active ? 'page' : undefined}
      className={`min-w-9 rounded-full px-3 py-1.5 text-sm font-semibold transition active:scale-95 disabled:pointer-events-none disabled:opacity-30 ${active ? 'bg-accent text-black shadow-lg shadow-accent/25' : 'bg-white/10 hover:bg-white/20'}`}>
      {children}
    </button>
  )
}
