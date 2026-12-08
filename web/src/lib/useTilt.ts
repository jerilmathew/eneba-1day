import { useRef, type PointerEvent } from 'react'

/**
 * 3D tilt towards the mouse pointer. Spread the returned handlers on the
 * element that receives the pointer, and put `ref` on the element to tilt; its
 * style should use the CSS variables --rx and --ry (rotation) and --mx and
 * --my (pointer position, for a shine). Variables are set directly on the
 * element, so moving the mouse doesn't re-render React.
 */
export function useTilt<T extends HTMLElement>(maxDegrees = 12) {
  const ref = useRef<T>(null)

  function onPointerMove(event: PointerEvent) {
    const element = ref.current
    if (!element || event.pointerType !== 'mouse') return
    const box = element.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width // 0..1
    const y = (event.clientY - box.top) / box.height
    element.style.setProperty('--ry', `${(x - 0.5) * maxDegrees}deg`)
    element.style.setProperty('--rx', `${(0.5 - y) * maxDegrees}deg`)
    element.style.setProperty('--mx', `${x * 100}%`)
    element.style.setProperty('--my', `${y * 100}%`)
  }

  function onPointerLeave() {
    ref.current?.style.setProperty('--rx', '0deg')
    ref.current?.style.setProperty('--ry', '0deg')
  }

  return { ref, onPointerMove, onPointerLeave }
}
