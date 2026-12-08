import { Link, NavLink, useLocation } from 'react-router'
import SearchBox from './SearchBox'

// Shared header. Cart and sign-in are added in later steps.
export default function Header() {
  const location = useLocation()
  // On /search?q=..., the box shows the current search. The key gives the box
  // a fresh start on every page change, so its text never goes stale.
  const q = location.pathname === '/search' ? (new URLSearchParams(location.search).get('q') ?? '') : ''

  return (
    <header className="border-b border-white/10 bg-[#170f2e]">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          key<span className="text-[#FFC700]">market</span>
        </Link>
        <SearchBox key={location.pathname + location.search} initialText={q} />
        <NavLink
          to="/store"
          className={({ isActive }) => `text-sm font-semibold ${isActive ? 'text-[#FFC700]' : 'text-white/80 hover:text-white'}`}
        >
          Store
        </NavLink>
      </div>
    </header>
  )
}
