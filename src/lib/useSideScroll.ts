import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

/**
 * The style of a cell that stays at the left while a table scrolls sideways (the first column): it moves back by as
 * much as the table moved.
 */
export const PINNED: CSSProperties = { transform: 'translateX(var(--sx, 0px))' }

/** The same as {@link PINNED}, as a class. */
export const PINNED_CLASS = 'translate-x-[var(--sx,0px)]'

export interface SideScroll {
  /** The visible part. It clips the table sideways without becoming a scroll area. */
  viewport: RefObject<HTMLDivElement | null>
  /** The table and what moves with it. */
  content: RefObject<HTMLDivElement | null>
  /** The style of `content`: moved left by `x`, with `--sx` for the cells that stay pinned ({@link PINNED}). */
  style: CSSProperties
  /** How far the table has moved sideways, in pixels. */
  x: number
  /** True when the table is wider than the visible part. */
  wide: boolean
  /** True when the table has moved as far as it goes. */
  atEnd: boolean
  /** The width of the table, for the scrollbar. */
  full: number
  /** The scrollbar's element. */
  bar: RefObject<HTMLDivElement | null>
  /** Moves the table to `x` when its scrollbar is moved. */
  onBar: (x: number) => void
}

/**
 * Sideways scrolling for a table on a page that scrolls up and down: the page is the only scroll
 * area, so the column headings, the totals and the status line stick to the window. The table moves sideways by a
 * transform, from a sideways wheel or trackpad swipe (or Shift and the wheel) over it, from its scrollbar
 * (`SideScrollBar`), and when focus moves to something beside the visible part.
 */
export function useSideScroll(): SideScroll {
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [view, setView] = useState(0)
  const [full, setFull] = useState(0)
  const [x, setX] = useState(0)
  const max = Math.max(0, full - view)
  const state = useRef({ x: 0, max: 0 })
  state.current = { x, max }

  const moveTo = useCallback((to: number) => {
    const next = Math.max(0, Math.min(state.current.max, Math.round(to)))
    if (next === state.current.x) return false
    state.current.x = next
    setX(next)
    if (bar.current && bar.current.scrollLeft !== next) bar.current.scrollLeft = next
    return true
  }, [])

  useLayoutEffect(() => {
    const v = viewport.current
    const c = content.current
    if (!v || !c) return
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure())
    // A table grows past the content box without changing its size, so each table is watched too, also one drawn later
    const watched = new Set<Element>()
    const measure = () => {
      setView(v.clientWidth)
      setFull(c.scrollWidth)
      for (const table of c.querySelectorAll('table')) {
        if (watched.has(table)) continue
        watched.add(table)
        observer?.observe(table)
      }
    }
    measure()
    observer?.observe(v)
    observer?.observe(c)
    return () => observer?.disconnect()
  }, [])

  // A narrower table, or a wider window, leaves less to scroll
  useEffect(() => {
    if (x > max) moveTo(max)
  }, [x, max, moveTo])

  useEffect(() => {
    const v = viewport.current
    if (!v) return
    const onWheel = (e: WheelEvent) => {
      if (state.current.max <= 0 || e.ctrlKey) return
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
      // A turn the table cannot follow (already at its edge) is left to the page
      if (dx && moveTo(state.current.x + dx * (e.deltaMode === 1 ? 16 : 1))) e.preventDefault()
    }
    const onFocus = (e: FocusEvent) => {
      if (state.current.max <= 0 || !(e.target instanceof HTMLElement) || e.target === v) return
      const box = v.getBoundingClientRect()
      const r = e.target.getBoundingClientRect()
      if (r.right > box.right) moveTo(state.current.x + r.right - box.right)
      else if (r.left < box.left) moveTo(state.current.x - (box.left - r.left))
    }
    v.addEventListener('wheel', onWheel, { passive: false })
    v.addEventListener('focusin', onFocus)
    return () => {
      v.removeEventListener('wheel', onWheel)
      v.removeEventListener('focusin', onFocus)
    }
  }, [moveTo])

  return {
    viewport,
    content,
    style: { transform: x ? `translateX(${-x}px)` : undefined, '--sx': `${x}px` } as CSSProperties,
    x,
    wide: max > 0,
    atEnd: x >= max,
    full,
    bar,
    onBar: moveTo,
  }
}

/**
 * Keeps the height of `part` in the CSS variable `name` on `onto` while `active`, so sticky parts of a table can sit
 * beside it (the column headings under a sticky toolbar, the totals above a sticky bottom).
 */
export function useHeightVar(onto: RefObject<HTMLElement | null>, part: RefObject<HTMLElement | null>, name: string, active = true) {
  useLayoutEffect(() => {
    const el = onto.current
    const p = part.current
    if (!active || !el || !p) return
    const measure = () => el.style.setProperty(name, `${p.offsetHeight}px`)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(p)
    return () => observer.disconnect()
  }, [onto, part, name, active])
}

/**
 * For a `thead` on the page: its heading cells stick to the top of the window, under the app's header. Give the cells a
 * background as well, and the line under the headings as an inset shadow (a row's border does not stick with them).
 */
export const STICKY_HEAD_CELLS = '[&>tr>th]:sticky [&>tr>th]:top-[var(--header-h,0px)] [&>tr>th]:z-20 [&>tr>th]:shadow-[inset_0_-1px_0_var(--color-line)]'

/** For a `tfoot` in a SideScrollArea: its cells stick to the bottom of the window, above the area's sticky bottom. */
export const STICKY_FOOT_CELLS = '[&>tr>td]:sticky [&>tr>td]:bottom-[var(--table-foot,0px)] [&>tr>td]:z-20 [&>tr>td]:shadow-[inset_0_1px_0_var(--color-line)]'
