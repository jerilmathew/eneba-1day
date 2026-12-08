/** A rounded badge with the seller's first letter, coloured from the name. */
export default function SellerAvatar({ name }: { name: string }) {
  let hash = 0
  for (const char of name) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  const hue = (hash * 137) % 360 // 137° steps spread similar names far apart
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-black text-white shadow-inner"
      style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 50) % 360} 70% 35%))` }}
    >
      {name[0]}
    </span>
  )
}
