import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Suggestion } from '../lib/types'

// Header search box. While typing it shows up to 6 suggestions from
// /api/search/suggest (typo-tolerant); Enter opens the full results at /search?q=.
// Arrow keys move through the suggestions, Escape closes them.
export default function SearchBox({ initialText = '' }: { initialText?: string }) {
  const navigate = useNavigate()
  const [text, setText] = useState(initialText)
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1) // highlighted suggestion, -1 = none

  // Ask for suggestions 200 ms after the last keystroke, not on every key.
  useEffect(() => {
    const q = text.trim()
    if (!q) return
    let cancelled = false // ignore answers for text the user has already changed
    const timer = setTimeout(() => {
      api<Suggestion[]>(`/api/search/suggest?q=${encodeURIComponent(q)}`)
        .then((data) => {
          if (cancelled) return
          setSuggestions(data)
          setActive(-1)
        })
        .catch(() => !cancelled && setSuggestions([]))
    }, 200)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [text])

  function changeText(value: string) {
    setText(value)
    setOpen(true)
    if (!value.trim()) setSuggestions([])
  }

  function goTo(path: string) {
    setOpen(false)
    navigate(path)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const q = text.trim()
    if (active >= 0 && suggestions[active]) goTo(`/product/${suggestions[active].slug}`)
    else if (q) goTo(`/search?q=${encodeURIComponent(q)}`)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const showList = open && text.trim() !== '' && suggestions.length > 0

  return (
    <form onSubmit={submit} role="search" className="group relative w-full max-w-md">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/40 transition-colors group-focus-within:text-accent"
        fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input
        type="search"
        value={text}
        onChange={(e) => changeText(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        placeholder="Search games, DLC, gift cards…"
        aria-label="Search products"
        aria-expanded={showList}
        aria-controls="search-suggestions"
        role="combobox"
        autoComplete="off"
        className="w-full rounded-full border border-white/10 bg-white/5 py-2 pr-4 pl-10 text-sm text-white transition placeholder:text-white/40 focus:border-accent/60 focus:bg-white/10 focus:shadow-[0_0_0_4px_rgb(255_199_0_/_0.12)] focus:outline-none"
      />
      {showList && (
        <ul id="search-suggestions" role="listbox"
          className="absolute top-full right-0 left-0 z-20 mt-2 origin-top animate-scale-in overflow-hidden rounded-xl border border-white/10 bg-panel shadow-2xl shadow-black/60">
          {suggestions.map((s, i) => (
            <li key={s.slug} role="option" aria-selected={i === active}>
              {/* onMouseDown + preventDefault: pick it before the input's blur closes the list */}
              <button type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => goTo(`/product/${s.slug}`)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors ${i === active ? 'bg-white/10' : ''}`}>
                {s.cover_url && <img src={s.cover_url} alt="" className="h-10 w-7.5 shrink-0 rounded object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.title}</span>
                  <span className="text-xs text-white/50">{s.platform}</span>
                </span>
                <span className="whitespace-nowrap font-bold">{s.price_cents === null ? '—' : formatPrice(s.price_cents)}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" onMouseDown={(e) => e.preventDefault()}
              onClick={() => goTo(`/search?q=${encodeURIComponent(text.trim())}`)}
              className="w-full border-t border-white/10 px-4 py-2 text-left text-sm text-accent hover:bg-white/10">
              See all results for “{text.trim()}”
            </button>
          </li>
        </ul>
      )}
    </form>
  )
}
