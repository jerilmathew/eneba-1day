import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../lib/api'
import { typeLabel } from '../lib/format'
import type { ProductFilters, ProductPage } from '../lib/types'
import ProductCard from '../components/ProductCard'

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
  const [filters, setFilters] = useState<ProductFilters | null>(null)
  const [result, setResult] = useState<ProductPage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null) // query of the last finished request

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

  function applyPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    update({ min_price: String(form.get('min_price') ?? ''), max_price: String(form.get('max_price') ?? '') })
  }

  const page = result?.page ?? 1
  const q = searchParams.get('q') ?? ''
  const hasFilters = ['platform', 'region', 'type', 'min_price', 'max_price'].some((k) => searchParams.get(k))

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[220px_1fr]">
      <aside className="space-y-5">
        <h2 className="text-lg font-bold">Filters</h2>
        {filters && (
          <>
            <Select label="Type" value={searchParams.get('type') ?? ''} onChange={(v) => update({ type: v })}
              options={filters.types.map((t) => [t, typeLabel(t)])} />
            <Select label="Platform" value={searchParams.get('platform') ?? ''} onChange={(v) => update({ platform: v })}
              options={filters.platforms.map((p) => [p, p])} />
            <Select label="Region" value={searchParams.get('region') ?? ''} onChange={(v) => update({ region: v })}
              options={filters.regions.map((r) => [r, r])} />
          </>
        )}
        <form onSubmit={applyPrice} key={queryString} className="space-y-2">
          <span className="block text-sm font-semibold text-white/80">Price (€)</span>
          <div className="flex gap-2">
            <input name="min_price" type="number" min="0" step="0.01" placeholder="Min"
              defaultValue={searchParams.get('min_price') ?? ''} className={inputClass} />
            <input name="max_price" type="number" min="0" step="0.01" placeholder="Max"
              defaultValue={searchParams.get('max_price') ?? ''} className={inputClass} />
          </div>
          <button className="w-full rounded bg-white/10 py-1.5 text-sm font-semibold hover:bg-white/20">Apply</button>
        </form>
        {hasFilters && (
          <button onClick={() => setSearchParams(q ? { q } : {})} className="text-sm text-[#FFC700] hover:underline">
            Clear all filters
          </button>
        )}
      </aside>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">
            {q ? `Results for “${q}”` : 'Store'}{' '}
            {result && <span className="text-base font-normal text-white/60">· {result.total} products</span>}
          </h1>
          <label className="flex items-center gap-2 text-sm">
            <span className="whitespace-nowrap text-white/70">Sort by</span>
            <select value={searchParams.get('sort') ?? (q ? 'relevance' : 'name')} onChange={(e) => update({ sort: e.target.value })}
              className={`${inputClass} w-auto`}>
              {q && <option value="relevance">Best match</option>}
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        {error ? (
          <p className="rounded bg-red-500/20 p-4 text-red-200">Couldn't load products: {error}</p>
        ) : !result ? (
          <p className="text-white/60">Loading products… the first request can take about 30 seconds while the API wakes up.</p>
        ) : result.items.length === 0 ? (
          <p className="text-white/60">{q ? `Nothing found for “${q}”. Check the spelling or try fewer words.` : 'No products match these filters.'}</p>
        ) : (
          <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
            {result.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {result && result.total_pages > 1 && (
          <nav className="mt-6 flex justify-center gap-2" aria-label="Pagination">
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

const inputClass = 'w-full rounded border border-white/15 bg-[#2a1f4d] px-2 py-1.5 text-sm text-white'

type SelectProps = { label: string; value: string; options: (readonly [string, string])[]; onChange: (value: string) => void }

function Select({ label, value, options, onChange }: SelectProps) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-semibold text-white/80">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">All</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  )
}

type PageButtonProps = { children: React.ReactNode; onClick: () => void; disabled?: boolean; active?: boolean }

function PageButton({ children, onClick, disabled, active }: PageButtonProps) {
  return (
    <button onClick={onClick} disabled={disabled} aria-current={active ? 'page' : undefined}
      className={`rounded px-3 py-1.5 text-sm font-semibold disabled:opacity-40 ${active ? 'bg-[#FFC700] text-black' : 'bg-white/10 hover:bg-white/20'}`}>
      {children}
    </button>
  )
}
