import { useSyncExternalStore } from 'react'

/**
 * The color theme: Light or Dark. The choice is kept in this browser only. Nothing stored means Light. The page is
 * themed by `data-theme` on <html>, which an inline script in the page can set before the first paint (see the README), so there is no
 * flash. This module keeps it in step afterwards: it reacts to a change made in another tab and plays the reveal when the
 * person switches. A value saved by an earlier version, "system", is read once as the device setting.
 */
export type Theme = 'light' | 'dark'

export const THEME_KEY = 'drawingbook-theme'

/** The browser bar color per theme: the page canvas. A page that sets the theme before the first paint uses the same values. */
export const THEME_COLOR: Record<Theme, string> = { light: '#F1F1F2', dark: '#131316' }

/** A choice the browser would not save: it lasts until the page is closed. */
let unsaved: Theme | null = null

/** The saved choice; Light when nothing is saved or the browser blocks storage. */
export function storedTheme(): Theme {
  if (unsaved) return unsaved
  try {
    const v = localStorage.getItem(THEME_KEY)
    if (v === 'dark') return 'dark'
    if (v === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    return 'light'
  } catch {
    return 'light'
  }
}

const listeners = new Set<() => void>()

/** Put the theme on the page: the attribute the colors key on, the native-control hint and the browser bar. */
function paint(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

function refresh() {
  paint(storedTheme())
  listeners.forEach((l) => l())
}

/** Where the person last pressed, so the new theme can open from there. */
let lastPress: { x: number; y: number; at: number } | null = null

function origin(): { x: number; y: number } {
  if (lastPress && Date.now() - lastPress.at < 1500) return lastPress
  const el = document.activeElement
  if (el instanceof HTMLElement && el !== document.body) {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

/**
 * The switch as one reveal: the browser keeps a picture of the old page, the new theme is drawn underneath at once, and a
 * circle of it opens from where the person pressed. Nothing is animated element by element, so it stays smooth on a big
 * page. A browser without view transitions, or a person who asks for less motion, gets an instant change.
 */
function reveal(apply: () => void) {
  const root = document.documentElement
  const start = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }).startViewTransition
  if (!start || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply()
    return
  }
  const { x, y } = origin()
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const transition = start.call(document, apply)
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {
      // the transition was skipped (another one started): the theme is already applied
    })
}

/** Choose a theme and keep it for next time. A browser that blocks storage still gets the change for this visit. */
export function setTheme(theme: Theme) {
  reveal(() => {
    unsaved = null
    try {
      if (theme === 'light') localStorage.removeItem(THEME_KEY)
      else localStorage.setItem(THEME_KEY, theme)
    } catch {
      unsaved = theme
    }
    refresh()
  })
}

let started = false

/** Called once at start-up. Follows a change made in another tab. */
export function initTheme() {
  if (started) return
  started = true
  paint(storedTheme())
  window.addEventListener(
    'pointerdown',
    (e) => {
      lastPress = { x: e.clientX, y: e.clientY, at: Date.now() }
    },
    { capture: true, passive: true },
  )
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY || e.key === null) refresh()
  })
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** The theme in use right now, and a way to change it. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, storedTheme, storedTheme)
  return { theme, setTheme }
}
