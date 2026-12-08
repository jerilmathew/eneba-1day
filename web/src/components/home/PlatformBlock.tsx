import { Link } from 'react-router'
import { formatPrice } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useReveal } from '../../lib/useReveal'

type PlatformTile = { platform: string; product_count: number; from_price_cents: number | null; covers: string[] }

// Each platform's background picture and colours (the data comes from the
// backend; how it looks is the frontend's job). The gradient shows while the
// picture loads, and for unknown platforms (violet fallback).
const STYLES: Record<string, { from: string; to: string; glow: string; image?: string }> = {
  Steam: { from: '#0b2a4a', to: '#1a6fa8', glow: '102 192 244', image: '/platforms/steam.webp' },
  PSN: { from: '#0a1f8f', to: '#1d4fe0', glow: '46 139 255', image: '/platforms/psn.webp' },
  Xbox: { from: '#0b3d0b', to: '#1f8a1f', glow: '61 213 74', image: '/platforms/xbox.webp' },
  Nintendo: { from: '#8a0010', to: '#e0101e', glow: '255 59 59', image: '/platforms/nintendo.webp' },
}
const FALLBACK = { from: '#3b1a78', to: '#8a2be2', glow: '138 43 226' }

// "Shop by platform": a tile per platform, linking to the store filtered by it.
// Tiles, counts and covers come from GET /api/home/platforms.
export default function PlatformBlock({ title, source }: { title: string; source: string }) {
  const { data: tiles } = useApi<PlatformTile[]>(source)
  const ref = useReveal<HTMLElement>()

  return (
    <section ref={ref} className="reveal">
      <h2 className="mb-4 flex items-center gap-3 text-2xl font-black tracking-tight md:text-3xl">
        <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-accent to-pink" />
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {(tiles ?? Array.from({ length: 4 }, () => null)).map((tile, i) => {
          if (!tile) return <div key={i} className="skeleton h-44 rounded-3xl" />
          const style = STYLES[tile.platform] ?? FALLBACK
          return (
            <Link key={tile.platform} to={`/store?platform=${encodeURIComponent(tile.platform)}`}
              style={{ background: `linear-gradient(135deg, ${style.from}, ${style.to})`, animationDelay: `${i * 70}ms` }}
              className="group relative h-44 animate-fade-up overflow-hidden rounded-3xl p-5 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 sm:h-52">
              {/* Background picture. Scaled up a little to crop its rounded
                  black corners; zooms gently on hover. */}
              {style.image && (
                <span aria-hidden="true" className="absolute inset-0 scale-110 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-[1.18]"
                  style={{ backgroundImage: `url(${style.image})` }} />
              )}
              {/* Glow in the platform's colour, brighter on hover. */}
              <span aria-hidden="true" className="absolute -right-10 -bottom-10 size-48 rounded-full opacity-40 blur-3xl transition-opacity duration-500 group-hover:opacity-80"
                style={{ background: `rgb(${style.glow})` }} />
              {/* Three covers fanned out; they spread further on hover. */}
              <div aria-hidden="true" className="absolute -right-2 bottom-3 h-28 w-32 sm:h-36 sm:w-40">
                {tile.covers.map((cover, c) => (
                  <img key={cover} src={cover} alt="" loading="lazy"
                    className="absolute bottom-0 aspect-[3/4] h-full rounded-lg object-cover shadow-xl shadow-black/50 ring-1 ring-white/20 transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-105"
                    style={{
                      right: `${c * 18}px`,
                      zIndex: 3 - c,
                      rotate: `${(c - 1) * -8}deg`,
                    }} />
                ))}
              </div>
              <div className="relative flex h-full flex-col justify-between">
                <div>
                  <p className="text-xl font-black tracking-tight sm:text-2xl">{tile.platform}</p>
                  <p className="mt-0.5 text-xs font-semibold text-white/70">{tile.product_count} {tile.product_count === 1 ? 'product' : 'products'}</p>
                </div>
                <div>
                  {tile.from_price_cents !== null && (
                    <p className="text-xs text-white/70">from <span className="text-base font-black text-white">{formatPrice(tile.from_price_cents)}</span></p>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur transition group-hover:bg-white group-hover:text-black">
                    Shop <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
