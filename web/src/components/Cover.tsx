// Product picture. No official artwork is used: when a product has no
// cover_url, a gradient is drawn in a colour derived from its slug, so each
// product always gets the same colour.

function hueFor(text: string): number {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 360
  return hash
}

type Props = { slug: string; title: string; coverUrl: string | null; className?: string }

export default function Cover({ slug, title, coverUrl, className = '' }: Props) {
  if (coverUrl) {
    return <img src={coverUrl} alt={title} loading="lazy" className={`bg-white/5 object-cover ${className}`} />
  }
  const hue = hueFor(slug)
  return (
    <div
      role="img"
      aria-label={title}
      className={`flex items-end p-3 ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 45%), hsl(${(hue + 60) % 360} 70% 25%))` }}
    >
      <span className="line-clamp-2 text-sm font-bold text-white/90 drop-shadow">{title}</span>
    </div>
  )
}
