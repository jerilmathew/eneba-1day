import { useReveal } from '../../lib/useReveal'

// What the site does for a buyer. Fixed text (not a database block), shown
// at the end of the homepage. Every point is true of this build.
const FEATURES = [
  { icon: '⚡', title: 'Instant delivery', text: 'Your key appears on the order page as soon as payment goes through.' },
  { icon: '🏷️', title: 'Cheapest first', text: 'Every product lists all seller offers, lowest price at the top.' },
  { icon: '★', title: 'Rated sellers', text: 'See each seller’s rating next to their price before you buy.' },
  { icon: '🌍', title: 'Clear regions', text: 'Global or EU is shown on every product, so you know where it works.' },
]

export default function FeatureStrip() {
  const ref = useReveal<HTMLElement>()

  return (
    <section ref={ref} className="reveal grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {FEATURES.map((feature, i) => (
        <div key={feature.title} style={{ transitionDelay: `${i * 80}ms` }}
          className="gradient-border group rounded-2xl bg-panel/60 p-5 ring-1 ring-white/5 backdrop-blur transition hover:-translate-y-1 hover:bg-panel">
          <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-violet/40 to-pink/30 text-xl ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
            {feature.icon}
          </span>
          <h3 className="mt-4 font-bold">{feature.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-white/55">{feature.text}</p>
        </div>
      ))}
    </section>
  )
}
