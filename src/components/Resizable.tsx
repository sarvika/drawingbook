import { GripHorizontal, GripVertical } from 'lucide-react'
import { Children, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

/** The shares of the sections, in percent, each the same when none are given or their count does not match. */
function shares(sizes: number[] | undefined, count: number): number[] {
  if (sizes && sizes.length === count && sizes.every((s) => s > 0)) {
    const total = sizes.reduce((a, b) => a + b, 0)
    return sizes.map((s) => (s / total) * 100)
  }
  return Array.from({ length: count }, () => 100 / count)
}

const HANDLE_ROW = 'group relative z-10 w-px flex-none cursor-col-resize touch-none bg-line outline-none before:absolute before:inset-y-0 before:-inset-x-1 after:absolute after:inset-y-0 after:left-1/2 after:w-[3px] after:-translate-x-1/2 after:bg-accent after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100 data-[dragging]:after:opacity-100 motion-reduce:after:transition-none'
const HANDLE_COLUMN = 'group relative z-10 h-px flex-none cursor-row-resize touch-none bg-line outline-none before:absolute before:inset-x-0 before:-inset-y-1 after:absolute after:inset-x-0 after:top-1/2 after:h-[3px] after:-translate-y-1/2 after:bg-accent after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100 data-[dragging]:after:opacity-100 motion-reduce:after:transition-none'

/** The grip on the middle of a handle, which marks the rule as one that drags. It turns to the accent with the bar. */
const GRIP = 'pointer-events-none absolute top-1/2 left-1/2 z-[1] grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface text-subtle ring-1 ring-line-strong transition-colors group-hover:text-accent group-hover:ring-accent group-focus-visible:text-accent group-focus-visible:ring-accent group-data-[dragging]:text-accent group-data-[dragging]:ring-accent motion-reduce:transition-none'

/** The keyboard step of a handle in pixels, and the step with Shift held. */
const STEP = 16
const BIG_STEP = 80

export interface ResizableSectionsProps {
  children: ReactNode
  /** Sections side by side, with upright handles; otherwise top to bottom. */
  row: boolean
  /** The starting shares of the sections, in any unit: `[30, 70]` or `[1, 2]`. */
  defaultSizes?: number[]
  /** The least size of a section in pixels. */
  minSize: number
  /** Called with the shares in percent when a drag ends and on each key press. */
  onResize?: (sizes: number[]) => void
}

/**
 * The sections of a frame with a handle between each two that drags to share the space between them. Each handle is
 * a separator that takes the focus: the arrow keys move it, Home and End move it to either end, and a double click
 * returns the sections to their starting shares.
 */
export function ResizableSections({ children, row, defaultSizes, minSize, onResize }: ResizableSectionsProps) {
  const items = Children.toArray(children)
  const [sizes, setSizes] = useState(() => shares(defaultSizes, items.length))
  const [count, setCount] = useState(items.length)
  const [dragging, setDragging] = useState<number | null>(null)
  const panes = useRef<(HTMLDivElement | null)[]>([])
  const drag = useRef<{ start: number; before: number; pair: number; weights: number[] } | null>(null)

  // A section added or removed starts the shares over
  if (count !== items.length) {
    setCount(items.length)
    setSizes(shares(defaultSizes, items.length))
  }

  const extent = (el: HTMLDivElement | null | undefined) => {
    const box = el?.getBoundingClientRect()
    return box ? (row ? box.width : box.height) : 0
  }

  /** The shares after the section before handle `i` is set to `px` pixels, out of the two sections' `pair` pixels. */
  const resized = (weights: number[], i: number, px: number, pair: number) => {
    const total = weights[i]! + weights[i + 1]!
    if (pair <= 0) return weights
    const least = Math.min(minSize, pair / 2)
    const before = Math.min(Math.max(px, least), pair - least)
    const next = weights.slice()
    next[i] = (total * before) / pair
    next[i + 1] = total - next[i]!
    return next
  }

  const moveTo = (i: number, px: (before: number, pair: number) => number) => {
    const before = extent(panes.current[i])
    const pair = before + extent(panes.current[i + 1])
    const next = resized(sizes, i, px(before, pair), pair)
    setSizes(next)
    onResize?.(next)
  }

  const onPointerDown = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.focus()
    const before = extent(panes.current[i])
    drag.current = { start: row ? e.clientX : e.clientY, before, pair: before + extent(panes.current[i + 1]), weights: sizes }
    setDragging(i)
    document.body.style.cursor = row ? 'col-resize' : 'row-resize'
    document.body.style.userSelect = 'none'
  }

  const onPointerMove = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || dragging !== i) return
    setSizes(resized(d.weights, i, d.before + (row ? e.clientX : e.clientY) - d.start, d.pair))
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    drag.current = null
    setDragging(null)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    onResize?.(sizes)
  }

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? BIG_STEP : STEP
    const back = row ? 'ArrowLeft' : 'ArrowUp'
    const forward = row ? 'ArrowRight' : 'ArrowDown'
    if (e.key === back) moveTo(i, (b) => b - step)
    else if (e.key === forward) moveTo(i, (b) => b + step)
    else if (e.key === 'Home') moveTo(i, () => 0)
    else if (e.key === 'End') moveTo(i, (_, pair) => pair)
    else return
    e.preventDefault()
  }

  const reset = () => {
    const next = shares(defaultSizes, items.length)
    setSizes(next)
    onResize?.(next)
  }

  return items.map((child, i) => [
    i > 0 && (
      <div
        key={`handle-${i}`}
        role="separator"
        tabIndex={0}
        aria-label="Resize"
        aria-orientation={row ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(sizes[i - 1]!)}
        aria-valuemin={0}
        aria-valuemax={100}
        data-dragging={dragging === i - 1 || undefined}
        className={row ? HANDLE_ROW : HANDLE_COLUMN}
        onPointerDown={onPointerDown(i - 1)}
        onPointerMove={onPointerMove(i - 1)}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown(i - 1)}
        onDoubleClick={reset}
      >
        <span aria-hidden className={`${GRIP} ${row ? 'h-6 w-3' : 'h-3 w-6'}`}>
          {row ? <GripVertical className="size-3" strokeWidth={2} /> : <GripHorizontal className="size-3" strokeWidth={2} />}
        </span>
      </div>
    ),
    <div
      key={`pane-${i}`}
      ref={(el) => { panes.current[i] = el }}
      className="flex min-h-0 min-w-0 flex-col overflow-hidden *:min-h-0 *:flex-1"
      style={{ flex: `${sizes[i] ?? 0} 1 0px` }}
    >
      {child}
    </div>,
  ])
}
