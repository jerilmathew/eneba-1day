import { Link, NavLink } from 'react-router'

// Shared header. Search box, cart and sign-in are added in later steps.
export default function Header() {
  return (
    <header className="border-b border-white/10 bg-[#170f2e]">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          key<span className="text-[#FFC700]">market</span>
        </Link>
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
