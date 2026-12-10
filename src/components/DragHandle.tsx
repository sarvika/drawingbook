import { type ButtonHTMLAttributes, type Ref } from 'react'
import { GripVertical } from 'lucide-react'
import { cx } from './ui'

type HandleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  ref?: Ref<HTMLButtonElement>
  /** `sm` (24px) for dense rows and chips, `md` (28px) for cards and rows. */
  size?: 'sm' | 'md'
  /** The dragging state's text for the tooltip. Defaults to the handle's name. */
  title?: string
}

/**
 * The grip a drag starts from: a button with six dots, for an item of a sortable list or a tile. Spread the props of
 * `useSortable().handleProps(id)` or `useTileGrid().moveHandleProps(id)` on it. It turns off touch scrolling on itself
 * only, so a list still scrolls by touch anywhere else.
 */
export function DragHandle({ size = 'md', className, title, ...props }: HandleProps) {
  return (
    <button
      type="button"
      title={title ?? props['aria-label']}
      className={cx(
        'inline-grid flex-none cursor-grab touch-none place-items-center rounded-chip text-faint transition-colors hover:bg-ink/5 hover:text-ink-2 active:cursor-grabbing',
        size === 'sm' ? 'size-6' : 'size-7',
        className,
      )}
      {...props}
    >
      <GripVertical className={size === 'sm' ? 'size-3.5' : 'size-4'} strokeWidth={2} aria-hidden />
    </button>
  )
}

/**
 * The corner a tile is resized from: a button in its lower right corner, drawn as two short diagonal lines. Spread the
 * props of `useTileGrid().resizeHandleProps(id)` on it; the tile needs `position: relative` (the `TILE` classes).
 */
export function ResizeHandle({ className, title, ...props }: Omit<HandleProps, 'size'>) {
  return (
    <button
      type="button"
      title={title ?? props['aria-label']}
      className={cx('absolute right-1 bottom-1 grid size-6 cursor-nwse-resize touch-none place-items-center rounded-chip text-faint hover:bg-ink/5 hover:text-ink-2', className)}
      {...props}
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
        <path d="M11 4 4 11M11 8 8 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </svg>
    </button>
  )
}

export default DragHandle
