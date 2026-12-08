import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '../../lib/useApi'
import type { Banner } from '../../lib/types'

const SLIDE_MS = 6000

// Banner block: a full-width slider. It moves to the next banner every 6
// seconds (paused while the pointer is over it), cross-fades with a slow zoom,
// and shows a progress bar per banner. Arrows and bars switch slides by hand.
export default function BannerBlock({ source }: { title: string; source: string }) {
  const { data: banners } = useApi<Banner[]>(source)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = banners?.length ?? 0

  useEffect(() => {
    if (count < 2 || paused) return
    const timer = setTimeout(() => setActive((i) => (i + 1) % count), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [active, paused, count])

  if (!banners) return <div className="skeleton h-80 rounded-3xl md:h-[26rem]" />
  if (count === 0) return null

  const go = (step: number) => setActive((i) => (i + step + count) % count)

  return (
    <section
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="group/slider relative h-80 animate-fade-up overflow-hidden rounded-3xl shadow-2xl shadow-violet/20 ring-1 ring-white/10 md:h-[26rem]"
    >
      {banners.map((banner, i) => {
        const current = i === active
        return (
          <Link
            key={banner.id}
            to={banner.link}
            aria-hidden={!current}
            tabIndex={current ? 0 : -1}
            className={`group absolute inset-0 flex items-center transition-opacity duration-700 ${current ? 'z-10 opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <div
              aria-hidden="true"
              className={`absolute inset-0 bg-cover bg-[position:85%_center] transition-transform duration-[6000ms] ease-out md:bg-center ${current ? 'scale-105' : 'scale-100'}`}
              style={
                banner.image_url
                  ? { backgroundImage: `url(${JSON.stringify(banner.image_url)})` }
                  : { backgroundImage: 'linear-gradient(120deg, #4b1fa8, #8a2be2, #e2337f)' }
              }
            />
            {/* Darkens the left side so the text stays readable over the art (stronger on phones). */}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-ink/10 md:from-ink/50 md:via-transparent md:to-transparent" />
            {/* Keyed by `active`, so the text slides in again on every slide change. */}
            <div key={current ? active : undefined} className="relative isolate max-w-xl p-7 md:p-12">
              {/* Blurs and darkens the picture right behind the text, fading out
                  at the edges (the mask), so the words stay clear on busy art. */}
              <div aria-hidden="true"
                className="absolute -inset-x-6 inset-y-0 -z-10 bg-ink/40 backdrop-blur-xl [mask-image:radial-gradient(closest-side,#000_60%,transparent)] md:-inset-x-4" />
              <span className={`inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wider uppercase ring-1 ring-white/20 backdrop-blur ${current ? 'animate-fade-up' : ''}`}>
                <span className="size-1.5 animate-pulse rounded-full bg-accent" />
                Featured {i + 1}/{count}
              </span>
              <h2 className={`mt-4 text-3xl leading-[1.05] font-black tracking-tight drop-shadow-lg md:text-6xl ${current ? 'animate-fade-up [animation-delay:80ms]' : ''}`}>
                {banner.title}
              </h2>
              {banner.subtitle && (
                <p className={`mt-3 max-w-md text-white/80 md:text-lg ${current ? 'animate-fade-up [animation-delay:160ms]' : ''}`}>{banner.subtitle}</p>
              )}
              <span className={`mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-extrabold text-black shadow-lg shadow-accent/30 transition group-hover:shadow-accent/60 ${current ? 'animate-fade-up [animation-delay:240ms]' : ''}`}>
                Shop now <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </Link>
        )
      })}

      {count > 1 && (
        <>
          {(['‹', '›'] as const).map((arrow, i) => (
            <button
              key={arrow}
              type="button"
              onClick={() => go(i === 0 ? -1 : 1)}
              aria-label={i === 0 ? 'Previous banner' : 'Next banner'}
              className={`absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-2xl ring-1 ring-white/20 backdrop-blur transition hover:scale-110 hover:bg-black/50 md:grid ${
                i === 0 ? 'left-4 opacity-0 group-hover/slider:opacity-100' : 'right-4 opacity-0 group-hover/slider:opacity-100'
              }`}
            >
              {arrow}
            </button>
          ))}
          <div className="absolute right-7 bottom-6 left-7 z-20 flex gap-2 md:right-12 md:left-12">
            {banners.map((banner, i) => (
              <button key={banner.id} type="button" onClick={() => setActive(i)} aria-label={`Show banner ${i + 1}`}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/20 transition hover:bg-white/35">
                {i === active && (
                  <span
                    key={active}
                    className="block h-full origin-left animate-progress rounded-full bg-accent"
                    style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }}
                  />
                )}
                {i < active && <span className="block h-full rounded-full bg-white/60" />}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
