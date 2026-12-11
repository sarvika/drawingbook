import { Children, createContext, isValidElement, use, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react'

/** The three sizes of a grid. They follow the width of the grid's own area (a container query), not the screen. */
export type GridSize = 'sm' | 'md' | 'lg'

/** Gutter modes: wide (32px) for forms and text, narrow (16px) for cards, condensed (1px lines) for tiles. */
export type GridMode = 'wide' | 'narrow' | 'condensed'

/** How many columns a `Column` spans: a number, or `full` for every column of its grid at that size. */
export type GridSpan = number | 'full'

/** A value per size. A size left out takes the value of the next smaller size. */
export type GridBySize<T> = Partial<Record<GridSize, T>>

const SIZES: readonly GridSize[] = ['sm', 'md', 'lg']

/** Columns of an outer grid at each size. */
export const GRID_COLUMNS: Readonly<Record<GridSize, number>> = { sm: 4, md: 8, lg: 12 }

/** The width of the grid's area, in px, at which each size starts. `sm` is everything below `md`. */
export const GRID_BREAKPOINTS: Readonly<Record<Exclude<GridSize, 'sm'>, number>> = { md: 560, lg: 860 }

type Tracks = Record<GridSize, number>

/** The column count at each size of the nearest grid or column above, or null outside a grid. */
const TracksContext = createContext<Tracks | null>(null)

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

/**
 * Columns spanned at each size. A bare number is the span at `lg`; at the smaller sizes the column is full width.
 * An object gives the span per size, and a size left out takes the next smaller one (`sm` defaults to full).
 * Spans larger than the grid at a size are cut to its width.
 */
export function resolveSpan(span: GridSpan | GridBySize<GridSpan> | undefined, tracks: Tracks): Tracks {
  const bySize: GridBySize<GridSpan> = typeof span === 'object' ? span : span === undefined ? {} : { lg: span }
  let last: GridSpan = 'full'
  const out = { ...tracks }
  for (const size of SIZES) {
    const value: GridSpan = bySize[size] ?? last
    last = value
    out[size] = value === 'full' ? tracks[size] : clamp(Math.round(value), 1, tracks[size])
  }
  return out
}

/** Columns skipped before a column at each size, kept so the column still fits. Inherits like `resolveSpan`. */
export function resolveOffset(offset: number | GridBySize<number> | undefined, spans: Tracks, tracks: Tracks): Tracks {
  const bySize: GridBySize<number> = typeof offset === 'object' ? offset : { sm: offset ?? 0 }
  let last = 0
  const out = { sm: 0, md: 0, lg: 0 }
  for (const size of SIZES) {
    const value: GridSpan = bySize[size] ?? last
    last = value
    out[size] = clamp(Math.round(value), 0, tracks[size] - spans[size])
  }
  return out
}

const sizeVars = (prefix: string, values: Record<GridSize, string | number>) =>
  Object.fromEntries(SIZES.map((size) => [`--db-${prefix}-${size}`, values[size]])) as CSSProperties

type LayoutAttributes = Omit<HTMLAttributes<HTMLElement>, 'className' | 'style'>

export interface GridProps extends LayoutAttributes {
  /** Gutter between columns and rows. Default `narrow` (16px). */
  mode?: GridMode
  /** `start` keeps each column at its own height; `stretch` makes the columns of a row equally tall. Condensed grids always stretch. */
  align?: 'start' | 'stretch'
  /** Shows the columns as tinted bands over the content, for checking a layout. */
  showColumns?: boolean
  /**
   * The span of each child that is not a `Column`, for a row of equal parts such as stat cards: `{ md: 4, lg: 3 }` is
   * one per row on a small grid, two on a medium one and four on a large one. Each such child is placed in a `Column`.
   */
  span?: GridSpan | GridBySize<GridSpan>
  /** The element to render. Default `div`. */
  as?: ElementType
  children?: ReactNode
}

/**
 * A grid of 4, 8 or 12 columns, chosen by the width of its own area: from 560px it has 8 and from 860px 12.
 * Its children are `Column`s. A `Grid` inside a `Column` has as many columns as that column spans, so its columns
 * line up with the outer ones. Columns and rows are one gutter apart; nothing else sets spacing.
 */
export function Grid({ mode = 'narrow', align = 'start', showColumns = false, span, as: Tag = 'div', children, ...rest }: GridProps) {
  const parent = use(TracksContext)
  const tracks = parent ?? GRID_COLUMNS
  const grid = (
    <Tag
      {...rest}
      className="db-grid"
      data-mode={mode}
      data-align={mode === 'condensed' ? 'stretch' : align}
      data-show-columns={showColumns || undefined}
      style={sizeVars('tracks', tracks)}
    >
      <TracksContext value={tracks}>{span === undefined ? children : Children.map(children, (child) => (isValidElement(child) && child.type === Column ? child : <Column span={span}>{child}</Column>))}</TracksContext>
    </Tag>
  )
  return parent ? grid : <div className="db-grid-area">{grid}</div>
}

export interface ColumnProps extends LayoutAttributes {
  /** Columns spanned: a number for `lg` (full width below it), `full`, or a value per size such as `{ md: 4, lg: 5 }`. Default `full`. */
  span?: GridSpan | GridBySize<GridSpan>
  /** Columns skipped before this one: a number for every size, or a value per size. */
  offset?: number | GridBySize<number>
  /** The sizes at which the column is not shown. */
  hide?: GridSize | readonly GridSize[]
  /** The element to render. Default `div`. */
  as?: ElementType
  children?: ReactNode
}

/**
 * A cell of a `Grid`, spanning some of its columns. Its children stack one gutter apart and fill its width.
 * Write columns in the order they should be read on a narrow screen; wider sizes only place them side by side.
 */
export function Column({ span, offset, hide, as: Tag = 'div', children, ...rest }: ColumnProps) {
  const tracks = use(TracksContext) ?? GRID_COLUMNS
  const spans = resolveSpan(span, tracks)
  const offsets = resolveOffset(offset, spans, tracks)
  const hidden = new Set<GridSize>(typeof hide === 'string' ? [hide] : (hide ?? []))
  const place = Object.fromEntries(SIZES.map((s) => [s, `${offsets[s] ? offsets[s] + 1 : 'auto'} / span ${spans[s]}`])) as Record<GridSize, string>
  const show = Object.fromEntries(SIZES.map((s) => [s, hidden.has(s) ? 'none' : 'flex'])) as Record<GridSize, string>
  return (
    <Tag {...rest} className="db-col" style={{ ...sizeVars('col', place), ...sizeVars('show', show) }}>
      <TracksContext value={spans}>{children}</TracksContext>
    </Tag>
  )
}

/** The shapes an `AspectRatio` keeps, as width:height. */
export type Ratio = '1:1' | '2:1' | '3:2' | '4:3' | '16:9' | '2:3'

/** A box that keeps a fixed shape as its width changes, for charts, images and video. Its child fills it. */
export function AspectRatio({ ratio = '16:9', children }: { ratio?: Ratio; children?: ReactNode }) {
  const [w, h] = ratio.split(':')
  return <div className="db-ratio" style={{ aspectRatio: `${w} / ${h}` }}>{children}</div>
}
