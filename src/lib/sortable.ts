import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { announce } from '../components/ui'
import { useFlip } from './flip'

/** Where an item is or goes: its group and its index there. A target index counts the group without the moving item. */
export interface SortablePlace {
  group: string
  index: number
}

/** A move the person made: the item, where it was, and where it goes. */
export interface SortableMove {
  id: string
  from: SortablePlace
  to: SortablePlace
}

/** The item ids of each group, in order. A single list is one group. */
export type SortableGroups = Readonly<Record<string, readonly string[]>>

export interface SortableOptions {
  /** The item ids of each group, in order. Give `items` instead for a single list. */
  groups?: SortableGroups
  /** The item ids of a single list. */
  items?: readonly string[]
  /** Called once when an item is dropped in a new place. Apply it with `applyMove` or `moveItem`. */
  onMove: (move: SortableMove) => void
  /** Whether a move is allowed; a place it refuses shows no drop line and is skipped by the arrow keys. */
  canMove?: (move: SortableMove) => boolean
  /** How the items of a group are laid out. Default `vertical`. Groups sit side by side across it. */
  orientation?: 'vertical' | 'horizontal'
  /** The item's name, read out in announcements and on its handle ("Move Order 1042"). */
  name: (id: string) => string
  /** The group's name, read out when an item moves into it. */
  groupName?: (group: string) => string
}

/** The name of the group a single list (`items`) is kept under. */
export const LIST = 'list'

/** How far the pointer moves before a press on a handle becomes a drag, in px. */
export const DRAG_THRESHOLD = 4
/** The band at the edge of a scrolling area where a drag scrolls it, in px. */
export const SCROLL_EDGE = 48
const SCROLL_MAX = 14

/** A list with one item moved from one index to another. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  const [item] = next.splice(from, 1)
  if (item === undefined) return next
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item)
  return next
}

/** The groups with a move applied. Unchanged groups keep their arrays. */
export function applyMove<G extends SortableGroups>(groups: G, move: SortableMove): G {
  const { id, from, to } = move
  const source = groups[from.group]
  if (!source || source[from.index] !== id || !groups[to.group]) return groups
  if (from.group === to.group) return { ...groups, [to.group]: moveItem(source, from.index, to.index) }
  const target = [...groups[to.group]!]
  target.splice(Math.max(0, Math.min(to.index, target.length)), 0, id)
  return { ...groups, [from.group]: source.filter((_, i) => i !== from.index), [to.group]: target }
}

/** Where an item is now, or null when no group holds it. */
export function findPlace(groups: SortableGroups, id: string): SortablePlace | null {
  for (const [group, ids] of Object.entries(groups)) {
    const index = ids.indexOf(id)
    if (index >= 0) return { group, index }
  }
  return null
}

const samePlace = (a: SortablePlace, b: SortablePlace) => a.group === b.group && a.index === b.index

/** The nearest ancestor that scrolls, or the page. */
function scrollParent(el: Element | null): Element {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const s = getComputedStyle(n)
    if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth)) return n
  }
  return document.scrollingElement ?? document.documentElement
}

/** How far to scroll along one axis when the pointer is near an edge: more the closer it is. */
const edgeSpeed = (p: number, start: number, end: number) =>
  p < start + SCROLL_EDGE ? -Math.min(SCROLL_MAX, Math.ceil((start + SCROLL_EDGE - p) / 3)) : p > end - SCROLL_EDGE ? Math.min(SCROLL_MAX, Math.ceil((p - end + SCROLL_EDGE) / 3)) : 0

interface Drag {
  id: string
  from: SortablePlace
  /** Where the item would land; null where the drop is refused. */
  to: SortablePlace | null
  mode: 'pointer' | 'keyboard'
  dx: number
  dy: number
}

/** Classes for an item of a sortable list: the drop line before or after it, and the lift while it is dragged. */
export const SORTABLE_ITEM = [
  'relative',
  'data-[drop]:before:pointer-events-none data-[drop]:before:absolute data-[drop]:before:rounded-full data-[drop]:before:bg-accent data-[drop]:before:content-[""]',
  'data-[drop=top]:before:inset-x-0 data-[drop=top]:before:-top-[3px] data-[drop=top]:before:h-0.5',
  'data-[drop=bottom]:before:inset-x-0 data-[drop=bottom]:before:-bottom-[3px] data-[drop=bottom]:before:h-0.5',
  'data-[drop=left]:before:inset-y-0 data-[drop=left]:before:-left-[3px] data-[drop=left]:before:w-0.5',
  'data-[drop=right]:before:inset-y-0 data-[drop=right]:before:-right-[3px] data-[drop=right]:before:w-0.5',
  'data-[dragging]:z-20 data-[dragging]:shadow-raised data-[dragging]:cursor-grabbing',
  'data-[lifted]:outline-2 data-[lifted]:outline-offset-2 data-[lifted]:outline-accent',
].join(' ')

/** Classes for a group of a sortable board: a dashed accent edge when an item would drop into it while it is empty. */
export const SORTABLE_GROUP = 'data-[drop=inside]:outline-2 data-[drop=inside]:-outline-offset-2 data-[drop=inside]:outline-dashed data-[drop=inside]:outline-accent'

/**
 * Reorders the items of a list, or moves them between the groups of a board, with a pointer (mouse, pen or touch) or
 * the keyboard. A drag starts from an item's handle and moves the item with the pointer; a line shows where it will
 * land, and the page or the list scrolls near its edges. From the keyboard, Space or Enter on the handle picks the item
 * up, the arrow keys move the line, Space or Enter drops it and Escape puts it back. Each step is announced. The hook
 * holds only the drag; the app keeps the order and applies `onMove`.
 */
export function useSortable({ groups: groupsProp, items, onMove, canMove, orientation = 'vertical', name, groupName }: SortableOptions) {
  const groups: SortableGroups = groupsProp ?? { [LIST]: items ?? [] }
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const groupEls = useRef(new Map<string, HTMLElement>())
  const itemEls = useRef(new Map<string, HTMLElement>())
  const handleEls = useRef(new Map<string, HTMLElement>())
  const focusAfter = useRef<string | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const latest = useRef({ groups, onMove, canMove, name, groupName })
  const flip = useFlip(itemEls)
  useLayoutEffect(() => {
    latest.current = { groups, onMove, canMove, name, groupName }
  })
  useLayoutEffect(() => {
    const id = focusAfter.current
    if (id === null) return
    focusAfter.current = null
    handleEls.current.get(id)?.focus()
  })
  useEffect(() => () => stop.current?.(), [])

  const vertical = orientation === 'vertical'
  const set = (d: Drag | null) => {
    dragRef.current = d
    setDrag(d)
  }
  const allowed = (id: string, from: SortablePlace, to: SortablePlace) => latest.current.canMove?.({ id, from, to }) ?? true
  const othersIn = (group: string, id: string) => (latest.current.groups[group] ?? []).filter((i) => i !== id)
  const where = (to: SortablePlace, id: string) => {
    const { groups: g, groupName: gn } = latest.current
    const count = othersIn(to.group, id).length + 1
    const inGroup = gn && Object.keys(g).length > 1 ? ` in ${gn(to.group)}` : ''
    return `Position ${to.index + 1} of ${count}${inGroup}`
  }

  const finish = (commit: boolean) => {
    const d = dragRef.current
    if (!d) return
    flip.snapshot({ raise: d.id })
    set(null)
    const label = latest.current.name(d.id)
    if (commit && d.to && !samePlace(d.from, d.to)) {
      latest.current.onMove({ id: d.id, from: d.from, to: d.to })
      announce(`Moved ${label}. ${where(d.to, d.id)}.`)
    } else if (!commit || d.mode === 'keyboard') {
      announce(`${label} put back. ${where(d.from, d.id)}.`)
    }
    if (d.mode === 'keyboard') focusAfter.current = d.id
  }

  /** The place under the pointer: the nearest group, and the index among its other items by their midpoints. */
  const placeAt = (x: number, y: number, id: string, from: SortablePlace): SortablePlace | null => {
    let group: string | null = null
    let best = Infinity
    for (const [g, el] of groupEls.current) {
      if (!(g in latest.current.groups)) continue
      const r = el.getBoundingClientRect()
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))
      if (d < best) [group, best] = [g, d]
    }
    group ??= from.group
    const p = vertical ? y : x
    const index = othersIn(group, id).filter((i) => {
      const r = itemEls.current.get(i)?.getBoundingClientRect()
      return r ? (vertical ? r.top + r.height / 2 : r.left + r.width / 2) < p : false
    }).length
    const to = { group, index }
    return allowed(id, from, to) ? to : null
  }

  const pointerDown = (id: string) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || dragRef.current) return
    const from = findPlace(latest.current.groups, id)
    const item = itemEls.current.get(id)
    if (!from || !item) return
    const start = { x: e.clientX, y: e.clientY }
    const origin = item.getBoundingClientRect()
    let at = start
    let started = false
    let frame = 0

    const track = () => {
      const d = dragRef.current
      const r = item.getBoundingClientRect()
      // The item's untransformed place, which moves when its list scrolls under it.
      const shift = { x: r.left - (d?.dx ?? 0) - origin.left, y: r.top - (d?.dy ?? 0) - origin.top }
      set({ id, from, to: placeAt(at.x, at.y, id, from), mode: 'pointer', dx: at.x - start.x - shift.x, dy: at.y - start.y - shift.y })
    }
    const scroll = () => {
      const to = dragRef.current?.to
      const area = scrollParent(groupEls.current.get(to?.group ?? from.group) ?? item)
      const page = area === document.scrollingElement || area === document.documentElement
      const r = page ? { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth } : area.getBoundingClientRect()
      const sx = edgeSpeed(at.x, r.left, r.right)
      const sy = edgeSpeed(at.y, r.top, r.bottom)
      if (sx || sy) {
        if (page) window.scrollBy(sx, sy)
        else area.scrollBy(sx, sy)
        track()
      }
      frame = requestAnimationFrame(scroll)
    }
    const move = (ev: globalThis.PointerEvent) => {
      at = { x: ev.clientX, y: ev.clientY }
      if (!started) {
        if (Math.hypot(at.x - start.x, at.y - start.y) < DRAG_THRESHOLD) return
        started = true
        document.body.style.cursor = 'grabbing'
        document.body.style.userSelect = 'none'
        frame = requestAnimationFrame(scroll)
      }
      ev.preventDefault()
      track()
    }
    const end = (commit: boolean) => {
      cleanup()
      if (started) finish(commit)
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

  /** The next allowed place from the keyboard: along the list by `step`, or to the next group across it. */
  const stepPlace = (d: Drag, to: SortablePlace, key: string): SortablePlace => {
    const order = Object.keys(latest.current.groups)
    const len = (g: string) => othersIn(g, d.id).length
    const ok = (p: SortablePlace) => allowed(d.id, d.from, p)
    const along: Record<string, number> = vertical ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 }
    const across: Record<string, number> = vertical ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 }
    if (key === 'Home' || key === 'End') {
      const n = len(to.group)
      for (let k = 0; k <= n; k++) {
        const p = { group: to.group, index: key === 'Home' ? k : n - k }
        if (ok(p)) return p
      }
      return to
    }
    const dir = along[key]
    if (dir) {
      for (let i = to.index + dir; i >= 0 && i <= len(to.group); i += dir) if (ok({ group: to.group, index: i })) return { group: to.group, index: i }
      return to
    }
    const side = across[key]
    if (side) {
      for (let g = order.indexOf(to.group) + side; g >= 0 && g < order.length; g += side) {
        const group = order[g]!
        const n = len(group)
        // The same index where it exists, else the nearest allowed one.
        const tries = Array.from({ length: n + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - to.index) - Math.abs(b - to.index))
        const found = tries.find((index) => ok({ group, index }))
        if (found !== undefined) return { group, index: found }
      }
    }
    return to
  }

  const keyDown = (id: string) => (e: KeyboardEvent<HTMLElement>) => {
    const d = dragRef.current
    if (!d) {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return
      const from = findPlace(latest.current.groups, id)
      if (!from) return
      e.preventDefault()
      set({ id, from, to: from, mode: 'keyboard', dx: 0, dy: 0 })
      const across = Object.keys(latest.current.groups).length > 1 ? (vertical ? ', left and right to another group' : ', up and down to another group') : ''
      announce(`Picked up ${latest.current.name(id)}. ${where(from, id)}. Use the arrow keys to move it${across}, Space to drop it, Escape to cancel.`)
      return
    }
    if (d.id !== id || d.mode !== 'keyboard') return
    if (e.key === 'Tab') {
      finish(false)
      return
    }
    e.preventDefault()
    e.stopPropagation()
    if (e.key === ' ' || e.key === 'Enter') {
      if (!e.repeat) finish(true)
      return
    }
    if (e.key === 'Escape') {
      finish(false)
      return
    }
    const current = d.to ?? d.from
    const to = stepPlace(d, current, e.key)
    if (samePlace(to, current)) return
    set({ ...d, to })
    announce(where(to, id))
  }

  /** Moves an item without a drag, for a menu of moves (Move up, Move to a group): the alternative to dragging. */
  const moveTo = (id: string, to: SortablePlace): boolean => {
    const from = findPlace(latest.current.groups, id)
    if (!from || samePlace(from, to) || !allowed(id, from, to)) return false
    flip.snapshot({ raise: id })
    latest.current.onMove({ id, from, to })
    announce(`Moved ${latest.current.name(id)}. ${where(to, id)}.`)
    focusAfter.current = id
    return true
  }

  /** Where the drop line goes: before the item now at the target index, or after the last item. */
  const line = (() => {
    if (!drag?.to || samePlace(drag.from, drag.to)) return null
    const others = groups[drag.to.group]?.filter((i) => i !== drag.id) ?? []
    if (others.length === 0) return { group: drag.to.group, id: null, side: 'inside' as const }
    const before = others[drag.to.index]
    if (before !== undefined) return { group: drag.to.group, id: before, side: vertical ? ('top' as const) : ('left' as const) }
    return { group: drag.to.group, id: others[others.length - 1]!, side: vertical ? ('bottom' as const) : ('right' as const) }
  })()

  const keep = (map: { current: Map<string, HTMLElement> }, key: string) => (el: HTMLElement | null) => {
    if (el) map.current.set(key, el)
    else if (map.current.get(key)) map.current.delete(key)
  }

  return {
    /** The item being moved, or null. */
    active: drag?.id ?? null,
    /** Where it would land, or null. */
    target: drag?.to ?? null,
    /** Props for a group's container. With `items`, pass `LIST` (or use `listProps`). */
    groupProps: (group: string) => ({
      ref: keep(groupEls, group),
      'data-drop': line?.side === 'inside' && line.group === group ? ('inside' as const) : undefined,
    }),
    /** Props for the list's container, for a single list. */
    listProps: () => ({ ref: keep(groupEls, LIST) }),
    /** Props for an item. Give it the `SORTABLE_ITEM` classes, or style `data-drop`, `data-dragging` and `data-lifted`. */
    itemProps: (id: string) => {
      const dragging = drag?.id === id && drag.mode === 'pointer'
      return {
        ref: keep(itemEls, id),
        'data-dragging': dragging || undefined,
        'data-lifted': (drag?.id === id && drag.mode === 'keyboard') || undefined,
        'data-drop': line?.id === id ? line.side : undefined,
        style: dragging ? ({ transform: `translate3d(${drag.dx}px, ${drag.dy}px, 0)` } satisfies CSSProperties) : undefined,
      }
    },
    /** Props for an item's handle: a button the drag starts from. `DragHandle` takes them. */
    handleProps: (id: string) => ({
      ref: keep(handleEls, id),
      'aria-label': `Move ${name(id)}`,
      'aria-description': 'Press Space to pick up, then use the arrow keys.',
      onPointerDown: pointerDown(id),
      onKeyDown: keyDown(id),
      onBlur: () => {
        const d = dragRef.current
        if (d?.id === id && d.mode === 'keyboard') finish(false)
      },
    }),
    moveTo,
  }
}

export type Sortable = ReturnType<typeof useSortable>
