import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Scroll position per history entry (location.key), for this visit.
const positions = new Map<string, number>()
// False until the app has shown its first page; the first load is a "POP"
// navigation too, but it isn't a Back/Forward.
let appStarted = false

/**
 * Back/Forward return to where you were on that page; opening a new page
 * starts at the top. (The browser can't do this reliably for a single-page
 * app, because the page's content is drawn after it tries to restore.)
 * Filter changes on the same page keep the scroll position.
 */
export function useScrollRestoration() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const currentKey = useRef(location.key)
  const previousPath = useRef(location.pathname)

  // Take over from the browser, and keep noting where the current page is.
  useEffect(() => {
    appStarted = true
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const save = () => positions.set(currentKey.current, window.scrollY)
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [])

  // Runs before the browser paints the new page.
  useLayoutEffect(() => {
    currentKey.current = location.key
    const pathChanged = previousPath.current !== location.pathname
    previousPath.current = location.pathname

    if (navigationType === 'POP') {
      const target = positions.get(location.key)
      if (target === undefined) return
      // The page may still be growing (images, data); try for up to a second.
      let frame = 0
      let tries = 0
      const restore = () => {
        window.scrollTo({ top: target, behavior: 'instant' })
        if (Math.abs(window.scrollY - target) > 2 && tries++ < 60) frame = requestAnimationFrame(restore)
      }
      restore()
      return () => cancelAnimationFrame(frame)
    }
    if (pathChanged) window.scrollTo({ top: 0, behavior: 'instant' })
    // Note the position for the new entry right away: a filter change keeps
    // the scroll position without firing a scroll event.
    positions.set(location.key, window.scrollY)
  }, [location.key, location.pathname, navigationType])
}

/** True when this page was reached with Back/Forward (not the first load). */
export function useIsBackNavigation(): boolean {
  return useNavigationType() === 'POP' && appStarted
}
