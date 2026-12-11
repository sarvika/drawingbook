import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { announce } from '../components/ui'
import { useFlip } from './flip'
import { DRAG_THRESHOLD } from './sortable'

/** A tile of a grid layout, in grid cells: column `x` and row `y` from 0, `w` columns wide and `h` rows tall. */
export interface Tile {
  id: string
  x: number
  y: number
  w: number
  h: number
  minW?: number
  minH?: number
  maxW?: number
  maxH?: number
}

/** Whether two tiles share a cell. */
export const overlaps = (a: Tile, b: Tile): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

/** A tile kept inside the grid and within its own size limits. */
export function fitTile(t: Tile, columns: number): Tile {
  const w = clamp(Math.round(t.w), Math.min(t.minW ?? 1, columns), Math.min(t.maxW ?? columns, columns))
  const h = clamp(Math.round(t.h), t.minH ?? 1, t.maxH ?? Infinity)
  return { ...t, w, h, x: clamp(Math.round(t.x), 0, columns - w), y: Math.max(0, Math.round(t.y)) }
}

/** Places tiles in the given order: each moves down past the tiles placed before it, then up as far as it can go. */
function settle(order: readonly Tile[]): Map<string, Tile> {
  const placed: Tile[] = []
  for (const t of order) {
    let y = t.y
    while (placed.some((p) => overlaps({ ...t, y }, p))) y++
    while (y > 0 && !placed.some((p) => overlaps({ ...t, y: y - 1 }, p))) y--
    placed.push({ ...t, y })
  }
  return new Map(placed.map((t) => [t.id, t]))
}

const byPlace = (a: Tile, b: Tile) => a.y - b.y || a.x - b.x

/** The tiles with every gap above a tile closed. The array keeps its order. */
export function compactTiles(tiles: readonly Tile[]): Tile[] {
  const done = settle([...tiles].sort(byPlace))
  return tiles.map((t) => done.get(t.id)!)
}

/**
 * The layout with one tile moved or resized to `next`. Tiles whose middle is above the new top stay above it; the
 * others move below it, and every tile then rises to close the gaps. The array keeps its order.
 */
export function placeTile(tiles: readonly Tile[], next: Tile, columns: number): Tile[] {
  const moved = fitTile(next, columns)
  const others = tiles.filter((t) => t.id !== moved.id).sort(byPlace)
  const at = others.findIndex((t) => t.y + t.h / 2 > moved.y)
  const order = at < 0 ? [...others, moved] : [...others.slice(0, at), moved, ...others.slice(at)]
  const done = settle(order)
  return tiles.map((t) => done.get(t.id) ?? t)
}

/** The tiles in reading order (row, then column), for showing them in one column on a narrow screen. */
export const tileOrder = (tiles: readonly Tile[]): Tile[] => [...tiles].sort(byPlace)

const sameLayout = (a: readonly Tile[], b: readonly Tile[]) =>
  a.length === b.length && a.every((t, i) => t.x === b[i]!.x && t.y === b[i]!.y && t.w === b[i]!.w && t.h === b[i]!.h)

const cell = (t: Tile): CSSProperties => ({ gridColumn: `${t.x + 1} / span ${t.w}`, gridRow: `${t.y + 1} / span ${t.h}` })

/** Classes for a tile: the lift while it is dragged or picked up from the keyboard. */
export const TILE = 'relative min-w-0 data-[dragging]:z-20 data-[dragging]:shadow-raised data-[lifted]:outline-2 data-[lifted]:outline-offset-2 data-[lifted]:outline-accent'
/** Classes for the placeholder that shows where a dragged tile will land. */
export const TILE_PLACEHOLDER = 'pointer-events-none rounded-float border-2 border-dashed border-accent/60 bg-accent/5'

export interface TileGridOptions {
  tiles: readonly Tile[]
  /** Columns of the grid. */
  columns: number
  /** Height of one row, in px. */
  rowHeight: number
  /** Space between cells, in px. Default 16. */
  gap?: number
  /** Called with the new layout when a tile is dropped or resized. */
  onChange: (tiles: Tile[]) => void
  /** The tile's name, read out in announcements and on its handles. */
  name: (id: string) => string
}

interface TileDrag {
  id: string
  kind: 'move' | 'resize'
  mode: 'pointer' | 'keyboard'
  /** Where the person is putting the tile, before the others make room. */
  intent: Tile
  layout: Tile[]
  dx: number
  dy: number
}

/**
 * Arranges tiles on a grid that people rearrange: drag a tile by its handle to move it, or its corner to resize it, in
 * whole cells. The other tiles make room as it moves and rise to close gaps. From the keyboard, Space on the move handle
 * picks the tile up, the arrow keys move it a cell, Space drops it and Escape puts it back; the arrow keys on the resize
 * handle change its size at once. The hook holds only the drag; the app keeps the layout and saves `onChange`.
 */
export function useTileGrid({ tiles, columns, rowHeight, gap = 16, onChange, name }: TileGridOptions) {
  const [drag, setDrag] = useState<TileDrag | null>(null)
  const dragRef = useRef<TileDrag | null>(null)
  const gridEl = useRef<HTMLElement | null>(null)
  const tileEls = useRef(new Map<string, HTMLElement>())
  const stop = useRef<(() => void) | null>(null)
  const latest = useRef({ tiles, columns, onChange, name })
  const flip = useFlip(tileEls)
  useLayoutEffect(() => {
    latest.current = { tiles, columns, onChange, name }
  })
  useEffect(() => () => stop.current?.(), [])

  const set = (d: TileDrag | null) => {
    // The other tiles slide when the layout on screen changes; a tile following the pointer does not.
    const before = dragRef.current?.layout ?? latest.current.tiles
    if (d && !sameLayout(d.layout, before)) flip.snapshot({ skip: d.mode === 'pointer' ? d.id : null, raise: d.id })
    dragRef.current = d
    setDrag(d)
  }
  const tileOf = (id: string) => latest.current.tiles.find((t) => t.id === id)
  const placeText = (t: Tile) => `column ${t.x + 1}, row ${t.y + 1}`
  const sizeText = (t: Tile) => `${t.w} ${t.w === 1 ? 'column' : 'columns'} wide, ${t.h} ${t.h === 1 ? 'row' : 'rows'} tall`
  const layoutWith = (intent: Tile) => placeTile(latest.current.tiles, intent, latest.current.columns)
  const commit = (layout: Tile[], id: string, kind: TileDrag['kind']) => {
    if (sameLayout(layout, latest.current.tiles)) return false
    latest.current.onChange(layout)
    const t = layout.find((l) => l.id === id)!
    announce(`${latest.current.name(id)}: ${kind === 'move' ? placeText(t) : sizeText(t)}.`)
    return true
  }
  const finish = (save: boolean) => {
    const d = dragRef.current
    if (!d) return
    flip.snapshot({ raise: d.id })
    set(null)
    if (save && commit(d.layout, d.id, d.kind)) return
    if (!save || d.mode === 'keyboard') announce(`${latest.current.name(d.id)} put back.`)
  }

  const pointerDown = (id: string, kind: TileDrag['kind']) => (e: PointerEvent<HTMLElement>) => {
    const tile = tileOf(id)
    const grid = gridEl.current
    const el = tileEls.current.get(id)
    if (e.button !== 0 || dragRef.current || !tile || !grid || !el) return
    e.stopPropagation()
    const start = { x: e.clientX, y: e.clientY }
    const g0 = grid.getBoundingClientRect()
    const t0 = el.getBoundingClientRect()
    const colW = (g0.width - gap * (latest.current.columns - 1)) / latest.current.columns
    let at = start
    let started = false
    let frame = 0

    const track = () => {
      const g = grid.getBoundingClientRect()
      // The pointer's movement within the grid, counting any scrolling since the drag began.
      const dx = at.x - start.x + (g0.left - g.left)
      const dy = at.y - start.y + (g0.top - g.top)
      const intent =
        kind === 'move'
          ? { ...tile, x: Math.round((t0.left - g0.left + dx) / (colW + gap)), y: Math.round((t0.top - g0.top + dy) / (rowHeight + gap)) }
          : { ...tile, w: Math.round((t0.width + dx + gap) / (colW + gap)), h: Math.round((t0.height + dy + gap) / (rowHeight + gap)) }
      set({ id, kind, mode: 'pointer', intent, layout: layoutWith(intent), dx, dy })
    }
    const scroll = () => {
      const edge = 48
      const sy = at.y < edge ? -Math.ceil((edge - at.y) / 3) : at.y > window.innerHeight - edge ? Math.ceil((at.y - window.innerHeight + edge) / 3) : 0
      if (sy) {
        window.scrollBy(0, Math.max(-14, Math.min(14, sy)))
        track()
      }
      frame = requestAnimationFrame(scroll)
    }
    const move = (ev: globalThis.PointerEvent) => {
      at = { x: ev.clientX, y: ev.clientY }
      if (!started) {
        if (Math.hypot(at.x - start.x, at.y - start.y) < DRAG_THRESHOLD) return
        started = true
        document.body.style.cursor = kind === 'move' ? 'grabbing' : 'nwse-resize'
        document.body.style.userSelect = 'none'
        frame = requestAnimationFrame(scroll)
      }
      ev.preventDefault()
      track()
    }
    const end = (save: boolean) => {
      cleanup()
      if (started) finish(save)
    }
    const up = () => end(true)
    const cancel = () => end(false)
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== 'Escape' || !started) return
      ev.preventDefault()
      ev.stopPropagation()
      end(false)
    }
    const cleanup = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key, true)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      stop.current = null
    }
    stop.current = cleanup
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key, true)
  }

  /** One step of a picked-up tile: a column across, or down and up until its place changes. */
  const step = (d: TileDrag, key: string): TileDrag | null => {
    const current = d.layout.find((t) => t.id === d.id)!
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const intent = fitTile({ ...d.intent, x: current.x + (key === 'ArrowRight' ? 1 : -1), y: current.y }, latest.current.columns)
      return intent.x === current.x ? null : { ...d, intent, layout: layoutWith(intent) }
    }
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      const dir = key === 'ArrowDown' ? 1 : -1
      const bottom = Math.max(0, ...latest.current.tiles.map((t) => t.y + t.h))
      for (let y = current.y + dir; y >= 0 && y <= bottom; y += dir) {
        const intent = { ...d.intent, x: current.x, y }
        const layout = layoutWith(intent)
        const t = layout.find((l) => l.id === d.id)!
        if (t.y !== current.y) return { ...d, intent, layout }
      }
    }
    return null
  }

  const moveKey = (id: string) => (e: KeyboardEvent<HTMLElement>) => {
    const d = dragRef.current
    if (!d) {
      const tile = tileOf(id)
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat || !tile) return
      e.preventDefault()
      set({ id, kind: 'move', mode: 'keyboard', intent: tile, layout: [...latest.current.tiles], dx: 0, dy: 0 })
      announce(`Picked up ${latest.current.name(id)}, ${placeText(tile)}. Use the arrow keys to move it, Space to drop it, Escape to cancel.`)
      return
    }
    if (d.id !== id || d.mode !== 'keyboard') return
    if (e.key === 'Tab') return finish(false)
    e.preventDefault()
    e.stopPropagation()
    if (e.key === ' ' || e.key === 'Enter') return e.repeat ? undefined : finish(true)
    if (e.key === 'Escape') return finish(false)
    const next = step(d, e.key)
    if (!next) return
    set(next)
    announce(placeText(next.layout.find((t) => t.id === id)!))
  }

  const resizeKey = (id: string) => (e: KeyboardEvent<HTMLElement>) => {
    const tile = tileOf(id)
    const change = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
    if (!tile || !change || dragRef.current) return
    e.preventDefault()
    e.stopPropagation()
    const intent = fitTile({ ...tile, w: tile.w + change[0]!, h: tile.h + change[1]! }, latest.current.columns)
    if (intent.w === tile.w && intent.h === tile.h) return
    flip.snapshot()
    commit(layoutWith(intent), id, 'resize')
  }

  const shown = drag?.layout ?? tiles
  const original = (id: string) => tiles.find((t) => t.id === id)
  const floating = drag?.kind === 'move' && drag.mode === 'pointer' ? drag : null
  const landing = floating ? shown.find((t) => t.id === floating.id) : undefined

  return {
    /** The layout on screen: during a drag, with the other tiles making room. */
    layout: shown,
    /** The tile being moved or resized, or null. */
    active: drag?.id ?? null,
    /** Props for the grid element. */
    gridProps: () => ({
      ref: (el: HTMLElement | null) => {
        gridEl.current = el
      },
      style: { display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: `${rowHeight}px`, gap: `${gap}px` } satisfies CSSProperties,
    }),
    /** Props for a tile. Give it the `TILE` classes, or style `data-dragging` and `data-lifted`. */
    tileProps: (id: string) => {
      const dragged = floating?.id === id
      const t = dragged ? original(id) : shown.find((l) => l.id === id)
      return {
        ref: (el: HTMLElement | null) => {
          if (el) tileEls.current.set(id, el)
          else tileEls.current.delete(id)
        },
        'data-dragging': (drag?.id === id && drag.mode === 'pointer') || undefined,
        'data-lifted': (drag?.id === id && drag.mode === 'keyboard') || undefined,
        style: { ...(t ? cell(t) : {}), ...(dragged ? { transform: `translate3d(${floating.dx}px, ${floating.dy}px, 0)` } : {}) } satisfies CSSProperties,
      }
    },
    /** Where a dragged tile will land, to draw with `TILE_PLACEHOLDER`; null when no tile is dragged. */
    placeholder: landing ? { style: cell(landing) } : null,
    /** Props for a tile's move handle (`DragHandle` takes them). */
    moveHandleProps: (id: string) => ({
      'aria-label': `Move ${name(id)}`,
      'aria-description': 'Press Space to pick up, then use the arrow keys.',
      onPointerDown: pointerDown(id, 'move'),
      onKeyDown: moveKey(id),
      onBlur: () => {
        const d = dragRef.current
        if (d?.id === id && d.mode === 'keyboard') finish(false)
      },
    }),
    /** Props for a tile's resize handle (`ResizeHandle` takes them). */
    resizeHandleProps: (id: string) => ({
      'aria-label': `Resize ${name(id)}`,
      'aria-description': 'Use the arrow keys to change the size.',
      onPointerDown: pointerDown(id, 'resize'),
      onKeyDown: resizeKey(id),
    }),
  }
}

export type TileGrid = ReturnType<typeof useTileGrid>
