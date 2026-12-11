import { useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../lib/motion'
import { cx } from './ui'

interface SlideTextProps {
  /** The text shown now. */
  value: string
  /** Puts values in order (a month number, a year): a higher one than before slides in from the right, a lower one from the left. */
  order: number
  /** A fixed width in pixels, with the text centered in it, so the parts around it never move. */
  width?: number
  className?: string
}

/** How long the old text takes to leave; the new text arrives in the same time (see `.step-*` in the base styles). */
const LEAVE_MS = 170

/**
 * Text that slides when its value changes: the old text leaves toward the side you came from and the new text arrives
 * from the side you are going to, so a stepper (months, years) shows which way it moved. Both texts share one grid cell,
 * so the box is as wide as the wider of the two while they cross; set `width` to keep it the same size throughout.
 * With reduced motion the text just changes. Screen readers get the current text only.
 */
export default function SlideText({ value, order, width, className }: SlideTextProps) {
  const reduced = useReducedMotion()
  const last = useRef({ value, order })
  const [dir, setDir] = useState<'next' | 'prev' | null>(null)
  const [leaving, setLeaving] = useState<string | null>(null)

  useLayoutEffect(() => {
    if (last.current.value === value) return
    const way = order >= last.current.order ? 'next' : 'prev'
    const old = last.current.value
    last.current = { value, order }
    if (reduced) return
    setDir(way)
    setLeaving(old)
    const t = window.setTimeout(() => setLeaving(null), LEAVE_MS)
    return () => window.clearTimeout(t)
  }, [value, order, reduced])

  return (
    <span className={cx('inline-grid', width !== undefined && 'justify-items-center text-center', className)} style={width !== undefined ? { width } : undefined}>
      <span key={value} className={cx('col-start-1 row-start-1 whitespace-nowrap', dir && `step-in-${dir}`)}>{value}</span>
      {leaving !== null && dir && <span key={`out-${leaving}`} className={cx('col-start-1 row-start-1 whitespace-nowrap', `step-out-${dir}`)} aria-hidden>{leaving}</span>}
    </span>
  )
}
