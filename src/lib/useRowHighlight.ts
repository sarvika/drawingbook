import { useCallback, useRef, type MouseEvent } from 'react'

/** The look of the highlight bar: laid in the table, it moves by transform and fades; nothing about it is a React state. */
export const ROW_BAR =
  'pointer-events-none absolute inset-x-0 top-0 opacity-0 will-change-transform transition-[transform,height,opacity] duration-150 ease-out motion-reduce:transition-none'

/**
 * One highlight that glides to the row under the pointer (or the keyboard). It is moved straight on the element, with a
 * transform, so a mouse move re-draws nothing: no state changes, so no table or row is rendered again, and the glide
 * runs on the graphics card. It is placed without a glide when the pointer comes in from outside, then glides row to row.
 *
 * Give `wrap` to the element the bar is inside (a relative box that scrolls with the rows), `bar` to the bar, and
 * `over` and `leave` to the box's mouse events. `rowSelector` finds the row from what the pointer is over.
 */
export function useRowHighlight(rowSelector: string) {
  const wrap = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const placed = useRef(false)
  const last = useRef<Element | null>(null)

  const showRow = useCallback((row: HTMLElement) => {
    const box = wrap.current
    const el = bar.current
    if (!box || !el) return
    const a = row.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    const apply = () => {
      el.style.height = `${a.height}px`
      el.style.transform = `translate3d(0, ${a.top - b.top}px, 0)`
      el.style.opacity = '1'
    }
    if (!placed.current) {
      el.style.transition = 'none'
      apply()
      void el.offsetHeight
      el.style.transition = ''
      placed.current = true
    } else apply()
  }, [])

  const over = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      const row = (e.target as Element).closest(rowSelector)
      // The pointer moves over many cells of one row: the bar moves only when the row changes
      if (!row || row === last.current) return
      last.current = row
      showRow(row as HTMLElement)
    },
    [rowSelector, showRow],
  )

  const leave = useCallback(() => {
    last.current = null
    placed.current = false
    if (bar.current) bar.current.style.opacity = '0'
  }, [])

  return { wrap, bar, over, leave, showRow }
}
