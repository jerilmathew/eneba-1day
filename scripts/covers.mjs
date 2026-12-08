// Generates original SVG artwork for the seeded products and homepage banners:
//   web/public/covers/<slug>.svg   (300x400 product covers)
//   web/public/banners/<n>.svg     (1200x500 banner backgrounds, no text)
// No official game artwork is used: each cover is a simple scene picked by
// theme (fantasy, neon city, space...), with the title and platform drawn on.
// Run with: node scripts/covers.mjs   (the output is committed)

import { mkdirSync, writeFileSync } from 'node:fs'

const PRODUCTS = [
  ['elden-ring', 'Elden Ring', 'Steam', 'game', 'fantasy'],
  ['cyberpunk-2077', 'Cyberpunk 2077', 'Steam', 'game', 'neon'],
  ['minecraft-java-bedrock', 'Minecraft: Java & Bedrock Edition', 'Xbox', 'game', 'blocks'],
  ['red-dead-redemption-2', 'Red Dead Redemption 2', 'Steam', 'game', 'western'],
  ['witcher-3-complete', 'The Witcher 3: Wild Hunt Complete Edition', 'Steam', 'game', 'fantasy'],
  ['baldurs-gate-3', "Baldur's Gate 3", 'Steam', 'game', 'fantasy'],
  ['hogwarts-legacy', 'Hogwarts Legacy', 'Steam', 'game', 'fantasy'],
  ['ea-sports-fc-25', 'EA Sports FC 25', 'PSN', 'game', 'sport'],
  ['forza-horizon-5', 'Forza Horizon 5', 'Xbox', 'game', 'racing'],
  ['starfield', 'Starfield', 'Xbox', 'game', 'space'],
  ['zelda-tears-of-the-kingdom', 'The Legend of Zelda: Tears of the Kingdom', 'Nintendo', 'game', 'nature'],
  ['mario-kart-8-deluxe', 'Mario Kart 8 Deluxe', 'Nintendo', 'game', 'racing'],
  ['god-of-war-ragnarok', 'God of War Ragnarök', 'PSN', 'game', 'ember'],
  ['spider-man-2', "Marvel's Spider-Man 2", 'PSN', 'game', 'neon'],
  ['gta-v', 'Grand Theft Auto V', 'Steam', 'game', 'neon'],
  ['stardew-valley', 'Stardew Valley', 'Steam', 'game', 'nature'],
  ['hades-2', 'Hades II', 'Steam', 'game', 'ember'],
  ['helldivers-2', 'Helldivers 2', 'Steam', 'game', 'space'],
  ['black-myth-wukong', 'Black Myth: Wukong', 'Steam', 'game', 'ember'],
  ['elden-ring-shadow-of-the-erdtree', 'Elden Ring: Shadow of the Erdtree', 'Steam', 'dlc', 'fantasy'],
  ['cyberpunk-2077-phantom-liberty', 'Cyberpunk 2077: Phantom Liberty', 'Steam', 'dlc', 'neon'],
  ['xbox-game-pass-ultimate-3-months', 'Xbox Game Pass Ultimate 3 Months', 'Xbox', 'subscription', 'pass'],
  ['playstation-plus-essential-12-months', 'PlayStation Plus Essential 12 Months', 'PSN', 'subscription', 'pass'],
  ['steam-gift-card-20-eur', 'Steam Gift Card 20 EUR', 'Steam', 'gift_card', 'card'],
  ['nintendo-eshop-card-25-eur', 'Nintendo eShop Card 25 EUR', 'Nintendo', 'gift_card', 'card'],
]

const PLATFORM_COLORS = { Steam: '#1b2838', PSN: '#0050d8', Xbox: '#107c10', Nintendo: '#e60012' }

/** Small deterministic random generator, so every run draws the same art. */
function randomFor(text) {
  let seed = 0
  for (const char of text) seed = (seed * 31 + char.charCodeAt(0)) >>> 0
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

/** Picks one item, the same one every run for the same product. */
const pick = (rand, items) => items[Math.floor(rand() * items.length)]

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const sky = (id, top, bottom) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
  <rect width="300" height="400" fill="url(#${id})"/>`

function stars(rand, count, maxY = 260) {
  let out = ''
  for (let i = 0; i < count; i++) {
    out += `<circle cx="${(rand() * 300).toFixed(1)}" cy="${(rand() * maxY).toFixed(1)}" r="${(rand() * 1.4 + 0.3).toFixed(1)}" fill="#fff" opacity="${(rand() * 0.6 + 0.3).toFixed(2)}"/>`
  }
  return out
}

/** A jagged ridge line across the cover, as a filled polygon. */
function ridge(rand, baseY, height, color, steps = 8) {
  const points = ['0,400']
  for (let i = 0; i <= steps; i++) {
    points.push(`${(i * 300) / steps},${(baseY - rand() * height).toFixed(1)}`)
  }
  points.push('300,400')
  return `<polygon points="${points.join(' ')}" fill="${color}"/>`
}

// One drawing function per theme. Each returns the scene behind the text.
const SCENES = {
  fantasy(r) {
    // [sky top, sky bottom, moon, far ridge, near ridge]
    const [top, bottom, moon, far, near] = pick(r, [
      ['#1a1040', '#4a2a6a', '#f5e6b8', '#2b1d4d', '#1c1236'],
      ['#06222e', '#1f6f78', '#d8fff6', '#0f3d47', '#082730'],
      ['#2e0b0b', '#b5532a', '#ffd9a0', '#5a1f14', '#2a0c08'],
      ['#2a2410', '#c9a43a', '#fff4c4', '#5a4a1c', '#2a220c'],
      ['#0d1430', '#3f5bb5', '#e4ecff', '#1d2a5c', '#0d1533'],
    ])
    const castleX = 40 + r() * 180
    return sky('s', top, bottom) + stars(r, 40)
      + `<circle cx="${40 + r() * 220}" cy="${70 + r() * 50}" r="${24 + r() * 16}" fill="${moon}" opacity="0.9"/>`
      + ridge(r, 250, 70, far) + ridge(r, 300, 50, near)
      + `<path d="M${castleX} 300 v-60 h10 v-15 h8 v15 h14 v-15 h8 v15 h10 v60 z" fill="${near}" stroke="#000" stroke-opacity="0.3"/>`
  },
  neon(r) {
    // [sky top, sky bottom, sun, windows/grid]
    const [top, bottom, sun, glow] = pick(r, [
      ['#12002b', '#ff2e88', '#ffb800', '#29e6ff'],
      ['#001428', '#00a3ff', '#ff3d3d', '#ffe600'],
      ['#1a0a00', '#ff7a00', '#fff2a8', '#ff2e88'],
      ['#0a0026', '#7a3cff', '#3dffd0', '#ff3df5'],
    ])
    let out = sky('s', top, bottom) + `<circle cx="${100 + r() * 100}" cy="210" r="70" fill="${sun}" opacity="0.85"/>`
    for (let x = 0; x < 300; x += 22) {
      const h = 80 + r() * 140
      out += `<rect x="${x}" y="${300 - h}" width="20" height="${h}" fill="#1a0533"/>`
      for (let y = 300 - h + 8; y < 290; y += 14) if (r() > 0.6) out += `<rect x="${x + 5}" y="${y}" width="4" height="5" fill="${glow}" opacity="0.8"/>`
    }
    out += `<rect y="300" width="300" height="100" fill="#0b0018"/>`
    for (let i = 1; i < 8; i++) out += `<line x1="0" y1="${300 + i * i * 1.8}" x2="300" y2="${300 + i * i * 1.8}" stroke="${glow}" stroke-width="1" opacity="0.5"/>`
    for (let i = -6; i <= 6; i++) out += `<line x1="150" y1="300" x2="${150 + i * 60}" y2="400" stroke="${glow}" stroke-width="1" opacity="0.5"/>`
    return out
  },
  blocks(r) {
    let out = sky('s', '#6ec6ff', '#bfe8ff')
    for (let x = 0; x < 300; x += 30) {
      const top = 220 + Math.floor(r() * 4) * 15
      out += `<rect x="${x}" y="${top}" width="30" height="15" fill="#5bbf3a"/><rect x="${x}" y="${top + 15}" width="30" height="${400 - top}" fill="#8b5a2b"/>`
      for (let y = top + 30; y < 400; y += 30) if (r() > 0.7) out += `<rect x="${x + 8}" y="${y}" width="10" height="10" fill="#6b4220"/>`
    }
    return out + `<rect x="230" y="50" width="40" height="40" fill="#fff6c2"/>`
  },
  western(r) {
    return sky('s', '#ff7b39', '#ffd27a') + `<circle cx="150" cy="230" r="60" fill="#fff1c1" opacity="0.9"/>`
      + `<path d="M0 270 h60 l15 -50 h70 l15 50 h140 v130 h-300 z" fill="#7a3415"/>`
      + ridge(r, 330, 25, '#4a1d0c') + `<path d="M230 330 v-40 m0 15 h-12 v-12 m12 22 h10 v-14" stroke="#2a0f06" stroke-width="6" fill="none"/>`
  },
  sport() {
    let out = sky('s', '#0d5c2e', '#16803f')
    for (let y = 0; y < 400; y += 50) out += `<rect y="${y}" width="300" height="25" fill="#ffffff" opacity="0.05"/>`
    return out + `<rect x="30" y="40" width="240" height="320" fill="none" stroke="#fff" stroke-width="3" opacity="0.7"/>
      <line x1="30" y1="200" x2="270" y2="200" stroke="#fff" stroke-width="3" opacity="0.7"/>
      <circle cx="150" cy="200" r="45" fill="none" stroke="#fff" stroke-width="3" opacity="0.7"/>
      <circle cx="150" cy="200" r="18" fill="#fff"/><path d="M150 186 l8 6 -3 9 h-10 l-3 -9 z" fill="#222"/>`
  },
  racing(r) {
    const [top, bottom, hills] = pick(r, [['#2a0a5e', '#ff6a3d', '#3b1460'], ['#0a3d62', '#6ad1ff', '#145a32']])
    let out = sky('s', top, bottom) + ridge(r, 220, 40, hills)
      + `<polygon points="120,200 180,200 300,400 0,400" fill="#2b2b38"/>`
    for (let i = 0; i < 6; i++) out += `<polygon points="${148 - i * 2},${210 + i * i * 6} ${152 + i * 2},${210 + i * i * 6} ${153 + i * 3},${222 + i * i * 7} ${147 - i * 3},${222 + i * i * 7}" fill="#ffd400"/>`
    for (let i = 0; i < 10; i++) {
      const y = 230 + r() * 160
      out += `<line x1="${r() * 60}" y1="${y}" x2="${r() * 60 + 40}" y2="${y}" stroke="#fff" stroke-width="2" opacity="0.4"/>`
    }
    return out
  },
  space(r) {
    const [planet, light] = pick(r, [['#c96b3c', '#e8925a'], ['#2f7fb5', '#7cc4f0'], ['#6b3fa0', '#b38ae0'], ['#3f8f5a', '#8fd6a5']])
    return sky('s', '#030312', '#1b1446') + stars(r, 90, 400)
      + `<circle cx="190" cy="150" r="60" fill="${planet}"/><circle cx="175" cy="135" r="60" fill="${light}" opacity="0.6"/>
      <ellipse cx="190" cy="150" rx="105" ry="20" fill="none" stroke="#f3d3a0" stroke-width="4" opacity="0.7" transform="rotate(-15 190 150)"/>
      <circle cx="70" cy="80" r="12" fill="#9fb4ff"/>`
  },
  nature(r) {
    const [top, bottom, far, near] = pick(r, [
      ['#7fd1ff', '#e6f7ff', '#7cc26a', '#4f9a45'],
      ['#ff9a6b', '#ffe3b3', '#c2a24a', '#8a6d2a'],
      ['#5ec8c0', '#d6fff8', '#5fae7a', '#2f7a55'],
    ])
    return sky('s', top, bottom) + `<circle cx="${50 + r() * 200}" cy="80" r="30" fill="#fff3a1"/>`
      + ridge(r, 250, 40, far, 5) + ridge(r, 300, 30, near, 5)
      + `<rect x="210" y="250" width="10" height="40" fill="#6b4220"/><circle cx="215" cy="240" r="28" fill="#2f7a34"/>`
  },
  ember(r) {
    // [sky top, sky bottom, halo, core/embers]
    const [top, bottom, halo, core] = pick(r, [
      ['#1a0505', '#8a1c0c', '#ff5a1f', '#ffb347'],
      ['#05101a', '#1c5a8a', '#7fd4ff', '#e8f7ff'],
      ['#140a00', '#7a5200', '#ffcc33', '#fff0b3'],
      ['#12001a', '#6a0c8a', '#ff4fd8', '#ffc2f2'],
    ])
    const cx = 90 + r() * 120
    let out = sky('s', top, bottom) + `<circle cx="${cx}" cy="170" r="80" fill="${halo}" opacity="0.35"/><circle cx="${cx}" cy="170" r="50" fill="${core}" opacity="0.6"/>`
    for (let i = 0; i < 40; i++) out += `<circle cx="${(r() * 300).toFixed(1)}" cy="${(r() * 320).toFixed(1)}" r="${(r() * 2 + 0.5).toFixed(1)}" fill="${core}" opacity="${(r() * 0.7 + 0.2).toFixed(2)}"/>`
    return out + ridge(r, 300, 60, '#120303', 6)
  },
  pass(r, product) {
    const color = PLATFORM_COLORS[product[2]]
    return sky('s', '#140b2e', color)
      + `<circle cx="150" cy="170" r="85" fill="none" stroke="#fff" stroke-width="14" opacity="0.9"/>
      <circle cx="150" cy="170" r="60" fill="#fff" opacity="0.12"/>
      <text x="150" y="${product[1].match(/(\d+) Months/) ? 190 : 185}" text-anchor="middle" font-size="56" font-weight="800" fill="#fff" font-family="Arial, Helvetica, sans-serif">${product[1].match(/(\d+) Months/)?.[1] ?? ''}</text>
      <text x="150" y="215" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" opacity="0.8" font-family="Arial, Helvetica, sans-serif" letter-spacing="3">MONTHS</text>`
  },
  card(r, product) {
    const color = PLATFORM_COLORS[product[2]]
    const amount = product[1].match(/(\d+) EUR/)?.[1] ?? ''
    return sky('s', '#140b2e', '#3a2370')
      + `<g transform="rotate(-8 150 170)"><rect x="55" y="105" width="190" height="125" rx="14" fill="${color}"/>
      <rect x="55" y="105" width="190" height="125" rx="14" fill="none" stroke="#fff" stroke-width="2" opacity="0.4"/>
      <rect x="75" y="125" width="34" height="26" rx="4" fill="#ffd76a"/>
      <text x="225" y="210" text-anchor="end" font-size="46" font-weight="800" fill="#fff" font-family="Arial, Helvetica, sans-serif">€${amount}</text></g>`
  },
}

/** Splits a title into lines of about `width` characters. */
function wrap(text, width) {
  const lines = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last && (last + ' ' + word).length <= width) lines[lines.length - 1] = last + ' ' + word
    else lines.push(word)
  }
  return lines
}

function cover(product) {
  const [slug, title, , type, theme] = product
  const rand = randomFor(slug)
  const lines = wrap(title, 16).slice(0, 4)
  const lineHeight = 28
  const firstY = 380 - (lines.length - 1) * lineHeight
  const text = lines
    .map((line, i) => `<text x="20" y="${firstY + i * lineHeight}" font-size="24" font-weight="800" fill="#fff" font-family="Arial, Helvetica, sans-serif">${esc(line)}</text>`)
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400">
  ${SCENES[theme](rand, product)}
  <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.75"/></linearGradient></defs>
  <rect y="${firstY - 60}" width="300" height="${460 - firstY}" fill="url(#fade)"/>
  ${text}
  <!-- the platform is shown as a chip by the site's product card, not drawn here -->
  ${type === 'dlc' ? '<rect x="240" y="14" width="46" height="24" rx="12" fill="#ffc700"/><text x="263" y="31" text-anchor="middle" font-size="12" font-weight="800" fill="#000" font-family="Arial, Helvetica, sans-serif">DLC</text>' : ''}
</svg>
`
}

// Banner backgrounds: the purple/pink gradient with drifting shapes, and a
// fan of three product covers on the right. The shapes drift slowly (a CSS
// animation inside the SVG, off for reduced-motion users). The banner text is
// drawn by the page on top, on the left.
const BANNER_COVERS = {
  1: ['witcher-3-complete', 'elden-ring', 'cyberpunk-2077'],
  2: ['nintendo-eshop-card-25-eur', 'minecraft-java-bedrock', 'steam-gift-card-20-eur'],
  3: ['playstation-plus-essential-12-months', 'starfield', 'xbox-game-pass-ultimate-3-months'],
}

/** A cover's drawing, to nest inside another SVG. Its ids get a prefix so
 *  three covers in one file don't clash. */
function nestedCover(slug, prefix) {
  const svg = cover(PRODUCTS.find((p) => p[0] === slug))
  return svg
    .slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
    .replace(/id="(\w+)"/g, `id="${prefix}$1"`)
    .replace(/url\(#(\w+)\)/g, `url(#${prefix}$1)`)
}

function banner(n) {
  const rand = randomFor(`banner-${n}`)
  const angle = [20, 60, 100][n - 1]
  let shapes = ''
  for (let i = 0; i < 14; i++) {
    const x = rand() * 1200
    const y = rand() * 500
    const size = 30 + rand() * 120
    // Each shape drifts on its own timing so the movement never looks synced.
    shapes += `<g class="d" style="animation-duration:${(8 + rand() * 8).toFixed(1)}s;animation-delay:-${(rand() * 8).toFixed(1)}s">`
    shapes += n === 2
      ? `<rect x="${x}" y="${y}" width="${size * 1.5}" height="${size}" rx="12" fill="#fff" opacity="${(rand() * 0.12 + 0.04).toFixed(2)}" transform="rotate(${(rand() * 40 - 20).toFixed(0)} ${x} ${y})"/>`
      : n === 3
        ? `<circle cx="${x}" cy="${y}" r="${size}" fill="none" stroke="#fff" stroke-width="${(rand() * 8 + 2).toFixed(0)}" opacity="${(rand() * 0.15 + 0.04).toFixed(2)}"/>`
        : `<polygon points="${x},${y} ${x + size},${y + size * 0.6} ${x - size * 0.3},${y + size}" fill="#fff" opacity="${(rand() * 0.12 + 0.04).toFixed(2)}"/>`
    shapes += '</g>'
  }

  // Three covers fanned out: [x, y, rotation]. The middle one is in front.
  const spots = [[700, 120, -12], [960, 120, 12], [830, 85, 0]]
  const fan = BANNER_COVERS[n].map((slug, i) => {
    const [x, y, rotate] = spots[i]
    return `<g transform="rotate(${rotate} ${x + 112} ${y + 150})" filter="url(#shadow)">
      <svg x="${x}" y="${y}" width="225" height="300" viewBox="0 0 300 400"><clipPath id="c${i}"><rect width="300" height="400" rx="22"/></clipPath><g clip-path="url(#c${i})">${nestedCover(slug, `b${i}`)}</g></svg>
    </g>`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="1200" height="500" preserveAspectRatio="xMidYMid slice">
  <defs><linearGradient id="g" gradientTransform="rotate(${angle} 0.5 0.5)"><stop offset="0" stop-color="#4b1fa8"/><stop offset="0.6" stop-color="#8a2be2"/><stop offset="1" stop-color="#e2337f"/></linearGradient>
  <linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#140b2e" stop-opacity="0.75"/><stop offset="0.55" stop-color="#140b2e" stop-opacity="0"/></linearGradient>
  <radialGradient id="spot" cx="0.72" cy="0.5" r="0.45"><stop offset="0" stop-color="#ffc700" stop-opacity="0.35"/><stop offset="1" stop-color="#ffc700" stop-opacity="0"/></radialGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0a0418" flood-opacity="0.6"/></filter></defs>
  <style>
    .d { animation: drift ease-in-out infinite alternate; transform-box: fill-box; transform-origin: center; }
    @keyframes drift { from { transform: translate(-18px, 12px) rotate(-6deg); } to { transform: translate(18px, -12px) rotate(6deg); } }
    @media (prefers-reduced-motion: reduce) { .d { animation: none; } }
  </style>
  <rect width="1200" height="500" fill="url(#g)"/>
  <rect width="1200" height="500" fill="url(#spot)"/>
  ${shapes}
  <rect width="1200" height="500" fill="url(#shade)"/>
  ${fan}
</svg>
`
}

const root = new URL('../web/public/', import.meta.url)
mkdirSync(new URL('covers/', root), { recursive: true })
mkdirSync(new URL('banners/', root), { recursive: true })
for (const product of PRODUCTS) writeFileSync(new URL(`covers/${product[0]}.svg`, root), cover(product))
for (const n of [1, 2, 3]) writeFileSync(new URL(`banners/${n}.svg`, root), banner(n))
console.log(`Wrote ${PRODUCTS.length} covers and 3 banners to web/public/`)
