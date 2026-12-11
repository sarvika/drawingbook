import { Children, type ReactNode } from 'react'
import { SORTABLE_GROUP, SORTABLE_ITEM, type Sortable } from '../lib/sortable'
import { TILE, TILE_PLACEHOLDER, type TileGrid } from '../lib/tileGrid'
import { DragHandle, ResizeHandle } from './DragHandle'
import { cx } from './ui'

/* ---------- Sortable list and board ---------- */

export interface SortableListProps {
  /** The `useSortable` result. */
  sortable: Sortable
  /** The group of a board this list shows. Left out, it is the single list of `useSortable({ items })`. */
  group?: string
  /** The list's name for screen readers, such as "Release steps". A board column names its list from its title. */
  label?: string
  /** `ol` when the order means something (steps, a ranking), `ul` otherwise. Default `ul`. */
  as?: 'ol' | 'ul'
  /** Shown while the list has no items. With it, the list keeps a least height of 96px, so it stays a place to drop into. */
  empty?: ReactNode
  children?: ReactNode
}

/**
 * The list of a sortable list or of one group of a board, with its items 6px apart. While a dragged item would drop
 * into it empty, it draws a dashed accent edge. Its children are `SortableItem`s.
 */
export function SortableList({ sortable, group, label, as: Tag = 'ul', empty, children }: SortableListProps) {
  const props = group === undefined ? sortable.listProps() : sortable.groupProps(group)
  const none = Children.count(children) === 0
  return (
    <Tag {...props} aria-label={label} className={cx(SORTABLE_GROUP, 'flex flex-col gap-1.5 rounded-item', empty !== undefined && 'min-h-24')}>
      {children}
      {none && empty !== undefined && <li className="grid flex-1 place-items-center text-xs text-faint">{empty}</li>}
    </Tag>
  )
}

export interface SortableItemProps {
  sortable: Sortable
  /** The item's id, as in the list or the groups given to `useSortable`. */
  id: string
  /** At the right, such as a `MenuButton` with "Move up" and "Move down" for those who do not drag. */
  actions?: ReactNode
  /** `md` (default) is a 44px row for a list; `sm` is a card for a board column, whose text wraps. */
  size?: 'sm' | 'md'
  children?: ReactNode
}

/**
 * An item of a `SortableList`: a white raised row with a `DragHandle` at the left, the content and the actions. It
 * draws the drop line before or after itself, and lifts while it is dragged.
 */
export function SortableItem({ sortable, id, actions, size = 'md', children }: SortableItemProps) {
  const sm = size === 'sm'
  return (
    <li
      {...sortable.itemProps(id)}
      className={cx(SORTABLE_ITEM, 'flex rounded-item bg-surface text-sm text-ink shadow-card', sm ? 'items-start gap-1 p-1.5' : 'h-11 items-center gap-2 px-1.5')}
    >
      <DragHandle size={size} {...sortable.handleProps(id)} />
      <span className={cx('min-w-0 flex-1', sm && 'py-0.5')}>{children}</span>
      {actions}
    </li>
  )
}

/**
 * A column of a board: a tinted area with a small title over its list, such as "To do · 3". The title also names the
 * column for screen readers.
 */
export function BoardColumn({ title, label, children }: { title: ReactNode; /** The column's name for screen readers when `title` is not plain text. */ label?: string; children?: ReactNode }) {
  return (
    <section aria-label={label ?? (typeof title === 'string' ? title : undefined)} className="flex min-w-0 flex-col gap-2 rounded-float bg-line-soft p-2">
      <h3 className="px-1.5 pt-1 text-xs font-medium text-subtle">{title}</h3>
      {children}
    </section>
  )
}

/* ---------- Tile grid ---------- */

/** The grid of `useTileGrid`: its tiles, and the dashed place where a dragged tile will land. Its children are `TileCard`s. */
export function Tiles({ grid, children }: { grid: TileGrid; children?: ReactNode }) {
  return (
    <div {...grid.gridProps()}>
      {children}
      {grid.placeholder && <div {...grid.placeholder} className={TILE_PLACEHOLDER} />}
    </div>
  )
}

export interface TileCardProps {
  grid: TileGrid
  /** The tile's id, as in the tiles given to `useTileGrid`. */
  id: string
  title: ReactNode
  /** Leaves out the resize corner, for a tile of a fixed size. */
  fixed?: boolean
  children?: ReactNode
}

/**
 * A tile of `Tiles`: a white raised card with its title and move handle along the top, the content at the bottom,
 * and a resize corner. It lifts while it is dragged.
 */
export function TileCard({ grid, id, title, fixed = false, children }: TileCardProps) {
  return (
    <section {...grid.tileProps(id)} className={cx(TILE, 'flex flex-col rounded-float bg-surface p-3 shadow-card')}>
      <div className="flex items-center gap-1">
        <h3 className="min-w-0 flex-1 truncate text-xs font-medium text-subtle">{title}</h3>
        <DragHandle size="sm" {...grid.moveHandleProps(id)} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end">{children}</div>
      {!fixed && <ResizeHandle {...grid.resizeHandleProps(id)} />}
    </section>
  )
}
