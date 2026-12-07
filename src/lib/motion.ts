import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Motion in one place. The same three durations and two curves are in base.css as --dur-fast, --dur-base, --dur-slow,
 * --ease-out and --ease-spring. Small things take 120 ms, most things 200 ms, large things 320 ms; nothing is over 500 ms.
 */
export const MOTION = {
  fast: 120,
  base: 200,
  slow: 320,
  /** A skeleton shows only after the wait has lasted this long, so a fast load never flashes a placeholder. */
  skeletonDelay: 200,
  /** Once a skeleton is on screen it stays at least this long, so it never flickers. */
  skeletonMin: 400,
  /** A figure counts up to its value in this time (ease-out), the first time it shows and when it changes. */
  countUp: 700,
  /** A list's first entrance: 30 ms between items, the first eight only. */
  stagger: 30,
  staggerMax: 8,
  easeOut: 'cubic-bezier(0.2, 0, 0, 1)',
  easeSpring: 'cubic-bezier(0.34, 1.4, 0.5, 1)',
} as const

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(cb: () => void) {
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

/** True when the person asked the device for less motion. Animations written in script check this; CSS ones use the media query. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}

/**
 * Keeps something on screen for a moment after it is closed, so it can animate out. `mounted` says whether to render it;
 * `closing` is true during that last moment (give the element data-closing so its exit animation runs). Under reduced
 * motion it unmounts at once.
 */
export function usePresence(open: boolean, ms: number = MOTION.fast + 30): { mounted: boolean; closing: boolean } {
  const reduced = useReducedMotion()
  const [mounted, setMounted] = useState(open)
  useEffect(() => {
    if (open) {
      setMounted(true)
      return
    }
    if (!mounted) return
    const t = window.setTimeout(() => setMounted(false), reduced ? 0 : ms)
    return () => window.clearTimeout(t)
  }, [open, mounted, ms, reduced])
  return { mounted: open || mounted, closing: !open && mounted }
}
