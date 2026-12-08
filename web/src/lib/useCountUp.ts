import { useEffect, useState } from 'react'

/**
 * Counts from 0 up to `target` over `ms` milliseconds (ease-out), for numbers
 * that animate in. Jumps straight to the target for reduced-motion users.
 */
export function useCountUp(target: number, ms = 900): number {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frame = requestAnimationFrame(() => setValue(target))
      return () => cancelAnimationFrame(frame)
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setValue(target * (1 - (1 - t) ** 3)) // ease-out cubic
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, ms])

  return value
}
