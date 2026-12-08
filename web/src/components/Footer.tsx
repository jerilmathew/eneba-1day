import { Link } from 'react-router'

const YEAR = new Date().getFullYear()

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['All products', '/store'],
      ['Games', '/store?type=game'],
      ['Gift cards', '/store?type=gift_card'],
      ['Subscriptions', '/store?type=subscription'],
      ['Wishlist', '/wishlist'],
    ],
  },
  {
    title: 'Platforms',
    links: [
      ['Steam', '/store?platform=Steam'],
      ['PlayStation', '/store?platform=PSN'],
      ['Xbox', '/store?platform=Xbox'],
      ['Nintendo', '/store?platform=Nintendo'],
    ],
  },
]

// Shared footer: shortcuts into filtered store views, and a note saying what
// this site is.
export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/5 bg-ink/60 backdrop-blur">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2 text-xl font-black tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-violet to-pink text-sm">k</span>
            key<span className="-ml-2 bg-gradient-to-r from-accent to-orange-400 bg-clip-text text-transparent">market</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/50">
            Digital game keys from rated sellers, cheapest offer first. Built as an internship assignment;
            not affiliated with Eneba or any game publisher. Payments are simulated.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h3 className="text-xs font-bold tracking-widest text-white/40 uppercase">{column.title}</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {column.links.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-white/70 transition hover:text-accent">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="border-t border-white/5 py-5 text-center text-xs text-white/30">© {YEAR} keymarket · cover art is original and generated</p>
    </footer>
  )
}
