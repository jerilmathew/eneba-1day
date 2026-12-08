import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'
import { useCart } from '../lib/cart'
import { useWishlist } from '../lib/wishlist'
import SearchBox from './SearchBox'

// Shared header: sticks to the top with a frosted-glass background. Logo,
// search with suggestions, Store link, cart with item count, and Sign in or
// the user's menu.
export default function Header() {
  const location = useLocation()
  const { count } = useCart()
  const wishlist = useWishlist()
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  // On /search?q=..., the box shows the current search. The key gives the box
  // a fresh start on every page change, so its text never goes stale.
  const q = location.pathname === '/search' ? (new URLSearchParams(location.search).get('q') ?? '') : ''
  const next = encodeURIComponent(location.pathname + location.search)

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-5">
        <Link to="/" className="group flex shrink-0 items-center gap-2 text-xl font-black tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-violet to-pink text-sm shadow-lg shadow-violet/30 transition-transform duration-300 group-hover:rotate-12">
            k
          </span>
          <span className="hidden md:inline">
            key<span className="bg-gradient-to-r from-accent to-orange-400 bg-clip-text text-transparent">market</span>
          </span>
        </Link>
        <SearchBox key={location.pathname + location.search} initialText={q} />
        <NavLink
          to="/store"
          className={({ isActive }) =>
            `relative hidden text-sm font-semibold transition-colors after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:bg-accent after:transition-all after:duration-300 sm:block ${
              isActive ? 'text-white after:w-full' : 'text-white/70 after:w-0 hover:text-white hover:after:w-full'
            }`
          }
        >
          Store
        </NavLink>

        <Link to="/wishlist" aria-label={`Wishlist, ${wishlist.items.length} saved`}
          className="relative hidden size-10 shrink-0 place-items-center rounded-full bg-white/5 ring-1 ring-white/10 transition hover:bg-white/10 sm:grid">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.1 4.5 6.7 4.5c2 0 3.4 1.1 4.3 2.4.9-1.3 2.3-2.4 4.3-2.4 3.6 0 5.5 3.7 3.9 6.9C19 15.6 12 20 12 20Z" />
          </svg>
          {wishlist.items.length > 0 && (
            <span key={wishlist.items.length} className="absolute -top-1 -right-1 grid h-5 min-w-5 animate-scale-in place-items-center rounded-full bg-pink px-1 text-[11px] font-black text-white shadow-lg shadow-pink/40">
              {wishlist.items.length}
            </span>
          )}
        </Link>

        <Link to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'key' : 'keys'}`}
          className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white/5 ring-1 ring-white/10 transition hover:bg-white/10">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="10" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" />
          </svg>
          {count > 0 && (
            // Keyed by the count, so the badge pops each time it changes.
            <span key={count} className="absolute -top-1 -right-1 grid h-5 min-w-5 animate-scale-in place-items-center rounded-full bg-accent px-1 text-[11px] font-black text-black shadow-lg shadow-accent/40">
              {count}
            </span>
          )}
        </Link>

        {user ? (
          <div className="relative shrink-0" onMouseLeave={() => setMenuOpen(false)}>
            <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-full bg-white/5 py-1 pr-3 pl-1 ring-1 ring-white/10 transition hover:bg-white/10">
              <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-accent to-orange-500 text-sm font-black text-black">
                {user.name[0]?.toUpperCase()}
              </span>
              <span className="hidden max-w-24 truncate text-sm font-semibold sm:block">{user.name}</span>
            </button>
            {menuOpen && (
              <div className="absolute top-full right-0 w-48 origin-top-right animate-scale-in pt-2">
                <div className="overflow-hidden rounded-2xl bg-panel shadow-2xl ring-1 shadow-black/50 ring-white/10">
                  <p className="truncate border-b border-white/10 px-4 py-3 text-xs text-white/50">{user.email}</p>
                  <Link to="/account" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10">Account</Link>
                  <Link to="/orders" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10">My orders</Link>
                  <Link to="/wishlist" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10">Wishlist</Link>
                  <button type="button" onClick={() => { signOut(); setMenuOpen(false) }}
                    className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-white/70 transition hover:bg-white/10 hover:text-red-300">
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Link to={`/login?next=${next}`}
            className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-black text-black shadow-lg shadow-accent/20 transition hover:shadow-accent/40">
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
