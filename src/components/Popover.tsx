import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { usePresence } from '../lib/motion'
import { cx } from './ui'

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** The controls in a panel that Tab can reach, in page order. */
const focusables = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => !x.matches(':disabled') && x.tabIndex >= 0 && !x.closest('[inert], [aria-hidden="true"]'))

/** A row of choices in a panel (pills, group tiles, the order switch): ← and → move inside it, ↑ and ↓ move past it. */
const ROW = '[role="group"], [role="radiogroup"]'

/** Fields that use ↑ and ↓ themselves (a text box moves its caret). */
const TYPING = 'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"])'

/**
 * The control ↓ (`step` 1) or ↑ (`step` -1) moves to from `at`: the next control that is not in the same row of choices.
 * In a row it lands on the chosen item, or the first one. Null at the end of the panel.
 */
const nextControl = (all: HTMLElement[], at: number, step: 1 | -1, panel: HTMLElement): HTMLElement | null => {
  const rowOf = (x: HTMLElement) => {
    const r = x.closest<HTMLElement>(ROW)
    return r && r !== panel && panel.contains(r) ? r : x
  }
  const from = at >= 0 ? rowOf(all[at]!) : null
  for (let i = at + step; i >= 0 && i < all.length; i += step) {
    const row = rowOf(all[i]!)
    if (row === from) continue
    if (row === all[i]) return all[i]!
    const items = all.filter((x) => rowOf(x) === row)
    return items.find((x) => x.matches('[aria-pressed="true"], [aria-checked="true"], [aria-selected="true"]')) ?? items[0]!
  }
  return null
}

/** Focuses the button a panel hangs from (the anchor itself or the button inside it). */
const focusAnchor = (anchor: RefObject<HTMLElement | null>) => {
  const el = anchor.current
  ;(el instanceof HTMLButtonElement ? el : el?.querySelector<HTMLElement>('button'))?.focus()
}

interface PopoverProps {
  open: boolean
  onClose: () => void
  /** The button the panel hangs from: it is placed under it and gets the focus back on Escape. */
  anchor: RefObject<HTMLElement | null>
  /** The name of the panel for screen readers. */
  label: string
  /** The width in pixels; on a narrow screen it is the screen's width less a margin. */
  width?: number
  /** The padding of the panel; off for a panel that draws its own. */
  padded?: boolean
  /**
   * A fixed height in pixels (less when the screen is shorter). The panel then does not scroll as a whole and does not
   * grow or shrink with its content: its children lay out a header, a scrolling body and a footer themselves.
   */
  height?: number
  children: ReactNode
}

/**
 * The panel under a toolbar button (Sort and group, Filters, Export): one look and one behavior for all of them. It is
 * drawn on the page body, so a card that clips its content does not cut it, and placed under the button: a button in
 * the right half of the screen hangs it from its right edge, one in the left half from its left edge. It follows the
 * button on scroll and resize, grows in from the button and shrinks away, closes on a click outside or on Escape (which
 * returns the focus to the button) and stays open while a list or a date picker opened inside it is used. A panel that
 * does not fit under the button opens above it when there is more room there; a panel taller than that room scrolls.
 *
 * From the keyboard: opening moves the focus to the first control in the panel (unless a control inside took it), Tab and
 * Shift+Tab go round the panel's controls, ↓ and ↑ move to the next and previous control (a row of choices counts as
 * one), and closing while the focus is inside returns it to the button.
 */
export default function Popover({ open, onClose, anchor, label, width = 304, padded = true, height, children }: PopoverProps) {
  const panel = useRef<HTMLDivElement>(null)
  const presence = usePresence(open)
  const [at, setAt] = useState<{ top?: number; bottom?: number; left?: number; right?: number; origin: string; max: number; h?: number } | null>(null)

  const place = useCallback(() => {
    const r = anchor.current?.getBoundingClientRect()
    if (!r) return
    const w = Math.min(width, window.innerWidth - 16)
    // A fixed height depends on the screen only, never on where the button is (it changes while the page scrolls); the panel
    // stays on screen by moving up instead of getting shorter
    const h = height ? Math.min(height, window.innerHeight - 24) : undefined
    const below = window.innerHeight - r.bottom - 18
    const above = r.top - 18
    // A panel without a fixed height opens above the button when its content does not fit under it and there is more room
    // above; the content height is known once the panel is drawn
    const natural = h ? undefined : panel.current?.scrollHeight
    const up = natural !== undefined && natural > below && above > below
    const top = h ? Math.max(8, Math.min(r.bottom + 6, window.innerHeight - h - 12)) : up ? undefined : r.bottom + 6
    const bottom = up ? window.innerHeight - r.top + 6 : undefined
    const max = Math.max(240, up ? above : below)
    // A button in the right half hangs the panel from its right edge, one in the left half from its left edge
    const leftHalf = r.left + r.width / 2 < window.innerWidth / 2 && r.left + w <= window.innerWidth - 8
    const edge = up ? 'bottom' : 'top'
    if (!leftHalf && r.right - w >= 8) setAt({ top, bottom, right: Math.max(8, window.innerWidth - r.right), origin: `${edge} right`, max, h })
    else setAt({ top, bottom, left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), origin: `${edge} left`, max, h })
  }, [anchor, width, height])
  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    // A list or date picker opened inside the panel is drawn on the body too; its own clicks do not reach this listener
    const outside = (e: MouseEvent) => {
      const t = e.target as Node
      if (anchor.current?.contains(t) || panel.current?.contains(t)) return
      onClose()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      // A dialog, a list or a date picker above the panel takes the key first
      const above = document.querySelector('[aria-modal="true"], [role="listbox"]') || [...document.querySelectorAll('[role="dialog"]')].some((d) => d !== panel.current)
      if (above) return
      e.preventDefault()
      onClose()
      focusAnchor(anchor)
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', key)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('keydown', key)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place, anchor, onClose])

  // The focus goes into the panel once it is drawn, and back to the button when it closes with the focus inside
  const shown = !!at && presence.mounted
  // Placed again once drawn, when its content height is known
  useLayoutEffect(() => {
    if (open && shown) place()
  }, [open, shown, place])
  useEffect(() => {
    const el = panel.current
    if (!open || !shown || !el) return
    if (!el.contains(document.activeElement)) (focusables(el)[0] ?? el).focus()
    return () => {
      if (el.contains(document.activeElement)) focusAnchor(anchor)
    }
  }, [open, shown, anchor])

  // The panel is drawn on the page body, so Tab would leave it for the end of the page: it goes round the panel instead.
  // ↓ and ↑ step through the controls without going round; a control that uses them (a list, a calendar, a text box) keeps them.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const el = panel.current
    if (e.defaultPrevented || !el || !el.contains(e.target as Node)) return
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      if ((e.target as Element).closest(TYPING)) return
      const all = focusables(el)
      const to = nextControl(all, all.indexOf(document.activeElement as HTMLElement), e.key === 'ArrowDown' ? 1 : -1, el)
      if (!to) return
      e.preventDefault()
      to.focus()
      return
    }
    if (e.key !== 'Tab') return
    const all = focusables(el)
    if (all.length === 0) return
    const i = all.indexOf(document.activeElement as HTMLElement)
    const next = e.shiftKey ? (i <= 0 ? all.length - 1 : i - 1) : i === all.length - 1 ? 0 : i + 1
    e.preventDefault()
    all[next]!.focus()
  }

  if (!presence.mounted || !at) return null
  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      data-closing={presence.closing || undefined}
      className={cx('list-in fixed z-50 outline-none max-w-[calc(100vw-1rem)] rounded-float bg-surface shadow-menu ring-1 ring-ink/10', height ? 'flex flex-col overflow-hidden' : 'overflow-y-auto', padded && !height && 'p-3')}
      style={{ top: at.top, bottom: at.bottom, left: at.left, right: at.right, width, height: at.h, maxHeight: at.h ? undefined : at.max, transformOrigin: at.origin, '--pop-dy': at.bottom !== undefined ? '4px' : '-4px' } as CSSProperties}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>,
    document.body,
  )
}
