import { useEffect, useState } from 'react'

type Color = { src: string; rgb: string }

/**
 * The main colour of a cover picture, as "r g b" (for rgb(var(--x) / 0.5)).
 * The picture is drawn small onto a canvas and its most colourful pixels are
 * averaged, then made bright enough to glow on the dark page. Each product
 * page uses it to tint its glows and highlights, so every game looks different.
 * Returns null until the picture has loaded.
 */
export function useCoverColor(src: string | null): string | null {
  const [color, setColor] = useState<Color | null>(null)

  useEffect(() => {
    if (!src) return
    let cancelled = false
    const image = new Image()
    image.onload = () => {
      if (cancelled) return
      const canvas = document.createElement('canvas')
      canvas.width = 24
      canvas.height = 32
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data

      // Average the pixels weighted by how colourful they are, so grey and
      // black areas (text, shadows) don't wash the colour out.
      let r = 0, g = 0, b = 0, total = 0
      for (let i = 0; i < pixels.length; i += 4) {
        const max = Math.max(pixels[i], pixels[i + 1], pixels[i + 2])
        const min = Math.min(pixels[i], pixels[i + 1], pixels[i + 2])
        const weight = (max - min) ** 2 + 1
        r += pixels[i] * weight
        g += pixels[i + 1] * weight
        b += pixels[i + 2] * weight
        total += weight
      }
      setColor({ src, rgb: brighten(r / total, g / total, b / total) })
    }
    image.src = src
    return () => {
      cancelled = true
    }
  }, [src])

  return color && color.src === src ? color.rgb : null
}

/** Keeps the hue but forces a strong, mid-bright colour. */
function brighten(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let hue = 0
  if (max !== min) {
    const d = max - min
    if (max === r) hue = ((g - b) / d) % 6
    else if (max === g) hue = (b - r) / d + 2
    else hue = (r - g) / d + 4
  }
  hue = (hue * 60 + 360) % 360
  // HSL -> RGB with saturation 75% and lightness 60%.
  const s = 0.75, l = 0.6
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = l - c / 2
  const [r1, g1, b1] =
    hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x]
  return [r1, g1, b1].map((v) => Math.round((v + m) * 255)).join(' ')
}
