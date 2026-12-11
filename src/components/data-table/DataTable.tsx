import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { ArrowDown, ChevronRight, ChevronUp, Columns3, Lock, RotateCcw, Rows3 } from 'lucide-react'
import { Button, Empty, ErrorText, SearchInput, cx } from '../ui'
import { ROW_BAR, useRowHighlight } from '../../lib/useRowHighlight'
import { usePageWheel } from '../../lib/usePageWheel'
import { PINNED, useHeightVar, useSideScroll } from '../../lib/useSideScroll'
import SideScrollBar from '../SideScrollBar'
import { CheckBox, PanelButton, Switch } from './parts'

export type Density = 'compact' | 'default' | 'comfortable'
const ROW_HEIGHT: Record<Density, number> = { compact: 40, default: 52, comfortable: 64 }
const DENSITY_LABEL: Record<Density, string> = { compact: 'Compact', default: 'Default', comfortable: 'Comfortable' }
const SELECT_W = 44
const ACTIONS_W = 128
/** An opaque soft accent, for selected rows (a sticky cell must not show what scrolls under it). */
const SELECTED_BG = 'bg-[color-mix(in_srgb,var(--color-accent-soft)_45%,var(--color-surface))]'

interface SectionItem {
  kind: 'section'
  key: string
  label: ReactNode
  open: boolean
}

interface RowItem<T> {
  kind: 'row'
  row: T
  id: string
  /** The place of the row, or of the row it is under, in the sorted rows. */
  index: number
  depth: 0 | 1
  /** The number of rows drawn under it when open. */
  under: number
  open: boolean
  parent?: string
}

type Item<T> = SectionItem | RowItem<T>

export interface DataColumn<T> {
  /** A key that does not change: it names the column in the saved settings. */
  key: string
  /** The heading, as text: it is listed in the Columns menu. */
  header: string
  cell: (row: T, ctx: { density: Density }) => ReactNode
  /** With this the heading sorts the table. */
  sortValue?: (row: T) => string | number | null | undefined
  /** The heading sorts although the table does not (the caller does: see `sort` and `onSort` of the table). */
  sortable?: boolean
  /** With this the search looks in the column. */
  searchText?: (row: T) => string
  align?: 'left' | 'right'
  /** Width in pixels at first (160); the column can be resized when \`resizable\` is on. */
  width?: number
  minWidth?: number
  /** A main column is always shown; an optional one (\`main: false\`) can be hidden in the Columns menu. Default: main. */
  main?: boolean
  /** An optional column that starts hidden. */
  hidden?: boolean
  /** The cell of the totals row. */
  total?: (rows: readonly T[]) => ReactNode
}

interface Saved {
  order?: string[]
  hidden?: string[]
  widths?: Record<string, number>
  density?: Density
}

const readSaved = (storageKey?: string): Saved => {
  if (!storageKey) return {}
  try {
    return JSON.parse(localStorage.getItem(`drawingbook.table.${storageKey}`) ?? '{}') as Saved
  } catch {
    return {}
  }
}

export interface DataTableProps<T> {
  /** The name of the table, for screen readers. */
  label: string
  columns: readonly DataColumn<T>[]
  rows: readonly T[]
  rowId: (row: T) => string | number
  /** Where the columns, their order and widths and the density are remembered (in this browser); without it nothing is. */
  storageKey?: string
  loading?: boolean
  error?: Error | null
  onRetry?: () => void
  /**
   * A sort that lives with the caller (a page that keeps it in its address): the table shows it and calls `onSort` with
   * the column's key when a heading is pressed, and does not sort the rows itself. Mark the columns `sortable`.
   */
  sort?: { key: string; dir: 1 | -1 } | null
  onSort?: (key: string) => void
  /** What to show when there are no rows (and no search). */
  empty?: ReactNode
  /** The search: the table filters its rows by the \`searchText\` of its columns. The value lives with the caller (so it can be in the address). */
  search?: { value: string; onChange: (value: string) => void; searches?: readonly string[]; placeholder?: string }
  /** More controls in the toolbar, after the search (a Filters button). */
  toolbar?: ReactNode
  /** The filters that are on, as chips (FilterChips), under the toolbar. */
  chips?: ReactNode
  /** More controls at the right end of the toolbar (Export). */
  actions?: ReactNode
  /** Check boxes in the first column; the batch bar replaces the toolbar while rows are ticked. */
  selectable?: boolean
  bulkActions?: (selected: readonly T[], clear: () => void) => ReactNode
  /** The Columns menu: hide the optional columns, reorder, reset. */
  columnsMenu?: boolean
  /** The Density menu: compact, default, comfortable. */
  density?: boolean
  /** Drag the edge of a heading to resize (double-click resets it). */
  resizable?: boolean
  /** Drag a heading to reorder (the Columns menu has arrows for the keyboard). */
  reorderable?: boolean
  /** The first column stays in view when the table scrolls sideways. */
  stickyFirst?: boolean
  /** A footer row from the \`total\` of the columns. */
  totals?: boolean
  /** More rows load as you scroll: this many at a time (true: 40). Without it every row is drawn. */
  infinite?: number | boolean
  /**
   * Loading from a server, a chunk at a time: the table calls this when the end comes into view (or "Load more" is
   * pressed) and the caller adds the next chunk to `rows`. Use it instead of `infinite`. Search and sort then work on the
   * rows loaded so far, so a screen with a server search passes its own.
   */
  onLoadMore?: () => void
  /** There are more rows on the server. */
  hasMore?: boolean
  /** A chunk is being fetched: three placeholder rows show at the end. */
  loadingMore?: boolean
  /** How many rows there are on the server, for "Showing 80 of 5,000". */
  totalCount?: number
  onRowClick?: (row: T) => void
  /** The last column: a visible action and a menu. */
  rowActions?: (row: T) => ReactNode
  /**
   * Sections: a heading row starts each run of rows with the same key, with the label and the number of rows in the
   * section. The table keeps the order of `rows`, so the caller sorts by section first; use it with a sort kept by the
   * caller (`sort` and `onSort`).
   */
  group?: (row: T) => { key: string; label: ReactNode }
  /**
   * A click on a section heading folds the section away and back. With `totals`, the heading shows the section's totals
   * under the columns, so a folded section still shows its figures.
   */
  collapsibleSections?: boolean
  /** The count in a section heading ("3 rows" without it). */
  sectionCount?: (n: number) => string
  /**
   * Rows with rows under them: `rows` gives the rows under a row (null or empty for none) and `label` names them for the
   * button that opens them ("Ada Lovelace's orders"). The rows under a row start folded; they are drawn under it,
   * indented, and are not sorted, ticked or counted by the table. A search matches a row by its own text or that of a row
   * under it, and opens it to show the rows that match. Right and Left open and fold the row the keyboard is on.
   */
  expandable?: { rows: (row: T) => readonly T[] | null | undefined; label: (row: T) => string }
  /**
   * The folded sections and the open rows (by `rowId`), when the caller keeps them, so it can fold and open them all
   * (`SortGroup`'s `sections`, which also gives Shift+Up and Shift+Down). Without them the table keeps its own.
   */
  fold?: {
    sections: ReadonlySet<string>
    onSections: (next: ReadonlySet<string>) => void
    rows: ReadonlySet<string>
    onRows: (next: ReadonlySet<string>) => void
  }
  /**
   * A height at which the body scrolls in its own area, the heading staying in view. Without it (the standard, as on
   * a report) the page scrolls: the toolbar and the column headings stick to the top of the window, the totals and
   * the status line to its bottom, and a table wider than its card scrolls sideways (see `useSideScroll`).
   */
  maxHeight?: number | string
}

/**
 * The data table of the design system: every part is a switch, so a screen turns on only what it needs. The look is
 * hairline rows under a quiet heading, with one highlight that slides from row to row. See docs/tables.md.
 */
export default function DataTable<T>({
  label, columns, rows, rowId, storageKey, loading = false, error, onRetry, empty, search, toolbar, chips, actions,
  selectable = false, bulkActions, columnsMenu = false, density: densityMenu = false, resizable = false, reorderable = false,
  stickyFirst = false, totals = false, infinite = false, sort: sortProp, onSort: onSortProp, onLoadMore, hasMore = false, loadingMore = false, totalCount, onRowClick, rowActions, group, maxHeight,
  collapsibleSections = false, sectionCount = (n) => `${n} ${n === 1 ? 'row' : 'rows'}`, expandable, fold,
}: DataTableProps<T>) {
  const saved = useMemo(() => readSaved(storageKey), [storageKey])
  const defaults = useMemo(() => ({ order: columns.map((c) => c.key), hidden: columns.filter((c) => c.hidden).map((c) => c.key) }), [columns])
  const [order, setOrder] = useState<string[]>(() => {
    const keys = columns.map((c) => c.key)
    const kept = (saved.order ?? []).filter((k) => keys.includes(k))
    // A column the saved order does not know (added since) goes after the column before it by default, or first
    const result = [...kept]
    keys.forEach((k, i) => {
      if (kept.includes(k)) return
      const before = i > 0 ? result.indexOf(keys[i - 1]!) : -1
      result.splice(before + 1, 0, k)
    })
    return result
  })
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set(saved.hidden ?? defaults.hidden))
  const [widths, setWidths] = useState<Record<string, number>>(saved.widths ?? {})
  const [density, setDensity] = useState<Density>(saved.density ?? 'default')
  const [ownSort, setOwnSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const controlled = onSortProp !== undefined
  const sort = controlled ? (sortProp ?? null) : ownSort
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [activeId, setActiveId] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState({ x: false, y: false })
  const [dragKey, setDragKey] = useState<string | null>(null)
  const [overKey, setOverKey] = useState<string | null>(null)
  const [ownFolded, setOwnFolded] = useState<ReadonlySet<string>>(new Set())
  const [ownOpened, setOwnOpened] = useState<ReadonlySet<string>>(new Set())
  const folded = fold?.sections ?? ownFolded
  const opened = fold?.rows ?? ownOpened
  const setFolded = fold?.onSections ?? setOwnFolded
  const setOpened = fold?.onRows ?? setOwnOpened
  // Without a height the page scrolls (see maxHeight); the table's area then only clips it sideways
  const page = maxHeight === undefined
  const side = useSideScroll()
  const own = useRef<HTMLDivElement>(null)
  const scroller = page ? side.viewport : own
  const noWheel = useRef<HTMLDivElement>(null)
  usePageWheel(page ? noWheel : own)
  // The heights of the sticky toolbar and the sticky bottom, as --table-tools and --table-foot on the table, so the
  // column headings stick under the toolbar and the totals above the bottom
  const box = useRef<HTMLDivElement>(null)
  const tools = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  useHeightVar(box, tools, '--table-tools', page)
  useHeightVar(box, foot, '--table-foot', page)
  // The highlight is moved on the element (no state), so a mouse move or a scroll does not render the table again
  const hl = useRowHighlight('[data-rid]')
  const inner = hl.wrap
  const sentinel = useRef<HTMLDivElement>(null)
  const lastTicked = useRef<number | null>(null)

  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(`drawingbook.table.${storageKey}`, JSON.stringify({ order, hidden: [...hidden], widths, density } satisfies Saved))
    } catch {
      /* the settings are only a convenience */
    }
  }, [storageKey, order, hidden, widths, density])

  const byKey = useMemo(() => new Map(columns.map((c) => [c.key, c])), [columns])
  const shown = useMemo(() => order.map((k) => byKey.get(k)).filter((c): c is DataColumn<T> => !!c && (c.main !== false || !hidden.has(c.key))), [order, byKey, hidden])
  const widthOf = (c: DataColumn<T>) => widths[c.key] ?? c.width ?? 160

  // Search, then sort
  const tokens = (search?.value ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const searchKey = tokens.join(' ')
  const matches = useCallback((r: T) => {
    const hay = columns.map((c) => c.searchText?.(r) ?? '').join(' ').toLowerCase()
    return tokens.every((t) => hay.includes(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns, searchKey])
  const filtered = useMemo(() => {
    if (tokens.length === 0) return rows
    return rows.filter((r) => matches(r) || (expandable?.rows(r) ?? []).some(matches))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, matches, expandable])
  const sorted = useMemo(() => {
    const col = sort ? byKey.get(sort.key) : null
    if (controlled || !sort || !col?.sortValue) return filtered
    const val = col.sortValue
    return [...filtered].sort((a, b) => {
      const x = val(a)
      const y = val(b)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      return sort.dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)))
    })
  }, [filtered, sort, byKey, controlled])

  // Infinite loading: more rows are drawn as the end comes into view
  const serverMode = !!onLoadMore
  const pageSize = serverMode ? Number.POSITIVE_INFINITY : typeof infinite === 'number' ? infinite : infinite ? 40 : Number.POSITIVE_INFINITY
  const [count, setCount] = useState(pageSize)
  useEffect(() => setCount(pageSize), [pageSize, searchKey, sort, rows])

  // What the body draws: section headings, and the rows of the open sections up to `count`, each followed by the rows
  // under it when it is open. A folded section shows its heading only, and does not use up `count`
  const sectionOf = group
  const { items, visible, cut } = useMemo(() => {
    const out: Item<T>[] = []
    const drawn: T[] = []
    let top = 0
    let last: string | null = null
    let stopped = false
    sorted.forEach((r, index) => {
      if (stopped) return
      const section = sectionOf?.(r)
      const closed = !!section && collapsibleSections && folded.has(section.key)
      if (!closed && top >= count) {
        stopped = true
        return
      }

      if (section && section.key !== last) out.push({ kind: 'section', key: section.key, label: section.label, open: !closed })
      last = section?.key ?? null
      if (closed) return
      top++
      const id = String(rowId(r))
      const all = expandable?.rows(r) ?? []
      // While searching, a row that does not match itself shows only the rows under it that do, and opens to show them
      const under = tokens.length > 0 && !matches(r) ? all.filter(matches) : all
      const open = under.length > 0 && (opened.has(id) || (tokens.length > 0 && !matches(r)))
      out.push({ kind: 'row', row: r, id, index, depth: 0, under: under.length, open })
      drawn.push(r)
      if (open) {
        under.forEach((u) => {
          out.push({ kind: 'row', row: u, id: String(rowId(u)), index, depth: 1, under: 0, open: false, parent: id })
          drawn.push(u)
        })
      }
    })
    return { items: out, visible: drawn, cut: stopped }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted, sectionOf, collapsibleSections, folded, count, expandable, opened, matches, searchKey, rowId])
  const rowsOfSection = useMemo(() => {
    const out = new Map<string, T[]>()
    if (group) sorted.forEach((r) => { const k = group(r).key; out.set(k, [...(out.get(k) ?? []), r]) })
    return out
  }, [sorted, group])
  const drawnTop = items.filter((x) => x.kind === 'row' && x.depth === 0).length
  const more = serverMode ? hasMore : cut
  const loadMore = useCallback(() => {
    if (serverMode) {
      if (hasMore && !loadingMore) onLoadMore?.()
    } else setCount((c) => c + pageSize)
  }, [serverMode, hasMore, loadingMore, onLoadMore, pageSize])
  useEffect(() => {
    const el = sentinel.current
    if (!more || !el || (!serverMode && !Number.isFinite(pageSize))) return
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && loadMore(), { root: page ? null : scroller.current, rootMargin: '240px' })
    io.observe(el)
    return () => io.disconnect()
  }, [more, loadMore, serverMode, pageSize, visible.length, loadingMore, page, scroller])

  // Selection
  const ids = useMemo(() => sorted.map((r) => String(rowId(r))), [sorted, rowId])
  useEffect(() => {
    const all = new Set(rows.map((r) => String(rowId(r))))
    setSelected((s) => (s.size === 0 || [...s].every((id) => all.has(id)) ? s : new Set([...s].filter((id) => all.has(id)))))
  }, [rows, rowId])
  const selectedRows = useMemo(() => sorted.filter((r) => selected.has(String(rowId(r)))), [sorted, selected, rowId])
  const allTicked = ids.length > 0 && ids.every((id) => selected.has(id))
  const someTicked = selected.size > 0 && !allTicked
  const tick = (index: number, on: boolean, shift: boolean) => {
    // The range is worked out now: the updater below runs later, after the last-ticked row has moved on
    const from = lastTicked.current
    const [a, b] = shift && from !== null ? [Math.min(from, index), Math.max(from, index)] : [index, index]
    setSelected((s) => {
      const n = new Set(s)
      for (let i = a; i <= b; i++) {
        const key = ids[i]
        if (key === undefined) continue
        if (on) n.add(key)
        else n.delete(key)
      }
      return n
    })
    lastTicked.current = index
  }
  const clearSelection = () => setSelected(new Set())

  useEffect(() => {
    if (activeId === null) return
    const row = inner.current?.querySelector<HTMLElement>(`[data-rid="${CSS.escape(activeId)}"]`)
    if (!row) return
    row.scrollIntoView({ block: 'nearest' })
    hl.showRow(row)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId])

  const rowItems = items.filter((x): x is RowItem<T> => x.kind === 'row')
  const toggleRow = (id: string, open: boolean) => { const n = new Set(opened); if (open) n.add(id); else n.delete(id); setOpened(n) }
  const toggleSection = (key: string) => { const n = new Set(folded); if (n.has(key)) n.delete(key); else n.add(key); setFolded(n) }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('input, textarea, select, button, a, [role="checkbox"], [role="switch"], [role="separator"]') && e.key !== 'Escape') return
    const at = activeId === null ? -1 : visible.findIndex((r) => String(rowId(r)) === activeId)
    const item = at >= 0 ? rowItems[at] : undefined
    const go = (i: number) => {
      e.preventDefault()
      const j = Math.max(0, Math.min(visible.length - 1, i))
      const r = visible[j]
      if (r) setActiveId(String(rowId(r)))
      if (i >= visible.length && more) loadMore()
    }
    if (e.key === 'ArrowDown') go(at + 1)
    else if (e.key === 'ArrowUp') go(at < 0 ? 0 : at - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(visible.length - 1)
    else if (e.key === 'ArrowRight' && item && item.under > 0 && !item.open) {
      e.preventDefault()
      toggleRow(item.id, true)
    } else if (e.key === 'ArrowLeft' && item && (item.open || item.parent)) {
      e.preventDefault()
      if (item.parent) setActiveId(item.parent)
      else toggleRow(item.id, false)
    } else if (e.key === 'Enter' && at >= 0 && onRowClick) {
      e.preventDefault()
      onRowClick(visible[at] as T)
    } else if (e.key === ' ' && selectable && item && item.depth === 0) {
      e.preventDefault()
      tick(item.index, !selected.has(activeId as string), e.shiftKey)
    } else if (e.key === 'Escape' && selected.size > 0) clearSelection()
  }

  // Sorting, resizing and reordering
  const onSort = (key: string) => {
    if (onSortProp) onSortProp(key)
    else setOwnSort((s) => (s?.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null))
  }
  const startResize = (c: DataColumn<T>, e: PointerEvent<HTMLElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const x0 = e.clientX
    const w0 = widthOf(c)
    const min = c.minWidth ?? 80
    const move = (ev: globalThis.PointerEvent) => setWidths((w) => ({ ...w, [c.key]: Math.max(min, Math.round(w0 + ev.clientX - x0)) }))
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const nudgeWidth = (c: DataColumn<T>, e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    setWidths((w) => ({ ...w, [c.key]: Math.max(c.minWidth ?? 80, widthOf(c) + (e.key === 'ArrowRight' ? 10 : -10)) }))
  }
  const move = (key: string, to: number) =>
    setOrder((o) => {
      const from = o.indexOf(key)
      if (from < 0 || to < 0 || to >= o.length) return o
      const n = [...o]
      n.splice(from, 1)
      n.splice(to, 0, key)
      return n
    })
  const drop = (e: DragEvent, target: string) => {
    e.preventDefault()
    if (dragKey && dragKey !== target) move(dragKey, order.indexOf(target))
    setDragKey(null)
    setOverKey(null)
  }

  const total = shown.reduce((n, c) => n + widthOf(c), 0) + (selectable ? SELECT_W : 0) + (rowActions ? ACTIONS_W : 0)
  const isDefault = order.join() === defaults.order.join() && [...hidden].sort().join() === [...defaults.hidden].sort().join() && Object.keys(widths).length === 0
  const stickyHead = cx('sticky z-30 bg-panel', page ? 'top-[calc(var(--header-h,0px)+var(--table-tools,0px))]' : 'top-0', scrolled.y && 'shadow-[0_8px_10px_-8px_rgba(24,24,27,.18)]')
  const stickyEdge = (page ? side.x > 2 : scrolled.x) ? 'shadow-[6px_0_8px_-6px_rgba(24,24,27,.18)]' : ''
  // The first column stays at the left: by sticky position in the table's own scroll area, by a transform on the page
  const pinClass = page ? 'relative' : 'sticky'
  const pinAt = (left: number): CSSProperties => (page ? PINNED : { left })
  const footBottom = page ? 'bottom-[var(--table-foot,0px)]' : 'bottom-0'
  // A row the keyboard moves to is scrolled clear of the sticky headings and bottom
  const rowMargins: CSSProperties | undefined = page
    ? { scrollMarginTop: 'calc(var(--header-h, 0px) + var(--table-tools, 0px) + 2.5rem)', scrollMarginBottom: 'var(--table-foot, 0px)' }
    : undefined
  const hasTotals = totals && shown.some((c) => c.total)
  const searching = tokens.length > 0

  const toolbarNode = selected.size > 0 && selectable ? (
    <div className="pop-in flex w-full flex-wrap items-center gap-2" role="toolbar" aria-label="Actions on the selected rows">
      <span className="rounded-pill bg-accent-soft px-3 py-1 text-sm font-medium text-accent-ink" aria-live="polite"><span key={selected.size} className="cycle-in inline-block tabular-nums">{selected.size}</span> selected</span>
      {bulkActions?.(selectedRows, clearSelection)}
      {!allTicked && ids.length > selected.size && <Button size="sm" variant="ghost" onClick={() => setSelected(new Set(ids))}>Select all {ids.length}</Button>}
      <Button size="sm" variant="ghost" className="ml-auto" onClick={clearSelection}>Cancel</Button>
    </div>
  ) : (
    <>
      {search && <SearchInput value={search.value} onChange={search.onChange} searches={search.searches} placeholder={search.placeholder} count={searching ? { shown: sorted.length, total: rows.length } : undefined} className="w-56" />}
      <span className="ml-auto flex flex-wrap items-center gap-2">
        {toolbar}
        {!search && !loading && <span className="text-xs tabular-nums text-subtle">{rows.length} rows</span>}
        {columnsMenu && (
          <PanelButton label="Columns" icon={Columns3} badge={columns.filter((c) => c.main === false && hidden.has(c.key)).length} width={288}>
            {() => (
              <>
                <div className="flex items-center justify-between pb-2"><span className="text-sm font-semibold text-ink">Columns</span><span className="text-xs text-subtle">Main columns stay on</span></div>
                <ul className="flex flex-col gap-0.5">
                  {order.map((k, i) => {
                    const c = byKey.get(k)
                    if (!c) return null
                    const main = c.main !== false
                    return (
                      <li key={k} className="flex h-9 items-center gap-1 rounded-item pl-1.5 pr-2 hover:bg-ink/5">
                        <span className="flex flex-none flex-col">
                          <button type="button" aria-label={`Move ${c.header} up`} aria-disabled={i === 0} onClick={() => i > 0 && move(k, i - 1)} className="grid h-3.5 w-5 cursor-pointer place-items-center text-subtle transition-colors hover:text-ink aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:text-subtle"><ChevronUp className="size-3.5" aria-hidden /></button>
                          <button type="button" aria-label={`Move ${c.header} down`} aria-disabled={i === order.length - 1} onClick={() => i < order.length - 1 && move(k, i + 1)} className="grid h-3.5 w-5 cursor-pointer place-items-center text-subtle transition-colors hover:text-ink aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:text-subtle"><ChevronUp className="size-3.5 rotate-180" aria-hidden /></button>
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm">{c.header || 'Actions'}</span>
                        {main ? <Lock className="size-3.5 flex-none text-faint" aria-label="Always shown" /> : <Switch on={!hidden.has(k)} label={`Show ${c.header}`} onChange={(on) => setHidden((h) => { const n = new Set(h); if (on) n.delete(k); else n.add(k); return n })} />}
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-2 flex justify-end pt-1">
                  <button type="button" disabled={isDefault} onClick={() => { setOrder(defaults.order); setHidden(new Set(defaults.hidden)); setWidths({}) }} className="group/reset inline-flex h-7 cursor-pointer items-center gap-1.5 text-xs font-medium text-subtle transition-colors hover:text-ink disabled:cursor-default disabled:opacity-40"><RotateCcw className={cx('size-3.5 transition-transform duration-500 ease-out motion-reduce:transition-none', !isDefault && 'group-hover/reset:-rotate-[360deg]')} aria-hidden />Reset columns</button>
                </div>
              </>
            )}
          </PanelButton>
        )}
        {densityMenu && (
          <PanelButton label="Density" icon={Rows3} width={216}>
            {(close) => (
              <div role="radiogroup" aria-label="Row height" className="flex flex-col gap-0.5">
                {(Object.keys(ROW_HEIGHT) as Density[]).map((d) => (
                  <button key={d} type="button" role="radio" aria-checked={density === d} onClick={() => { setDensity(d); close() }} className={cx('flex h-9 cursor-pointer items-center gap-2.5 rounded-item px-2.5 text-left text-sm transition-colors hover:bg-ink/5 active:scale-[0.99]', density === d && 'font-medium')}>
                    <span className={cx('grid size-4 flex-none place-items-center rounded-full border transition-colors', density === d ? 'border-accent bg-accent' : 'border-line-strong')}>{density === d && <span className="size-1.5 rounded-full bg-on-accent" />}</span>
                    <span className="flex-1">{DENSITY_LABEL[d]}</span><span className="text-xs tabular-nums text-subtle">{ROW_HEIGHT[d]}px</span>
                  </button>
                ))}
              </div>
            )}
          </PanelButton>
        )}
        {actions}
      </span>
    </>
  )

  return (
    <div ref={box} className="flex min-w-0 flex-col">
      <div ref={tools} className={cx(page && 'sticky top-[var(--header-h,0px)] z-40 bg-surface')}>
        {(search || toolbar || actions || columnsMenu || densityMenu || (selectable && selected.size > 0)) && <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">{toolbarNode}</div>}
        {chips && <div className="px-4 pb-3 empty:hidden sm:px-5">{chips}</div>}
      </div>
      {error && <div className="flex flex-wrap items-center gap-3 px-4 pb-2 sm:px-5"><ErrorText error={error} />{onRetry && <Button size="sm" onClick={onRetry}>Try again</Button>}</div>}
      <div
        ref={scroller}
        role="presentation"
        tabIndex={0}
        aria-label={`${label}: arrow keys move between rows`}
        onKeyDown={onKeyDown}
        onFocus={(e) => { if (e.target === e.currentTarget && activeId === null && visible[0]) setActiveId(String(rowId(visible[0]))) }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setActiveId(null) }}
        onScroll={page ? undefined : (e) => {
          // Only a change of the two flags renders the table again, not every scroll event
          const x = e.currentTarget.scrollLeft > 2
          const y = e.currentTarget.scrollTop > 2
          setScrolled((s) => (s.x === x && s.y === y ? s : { x, y }))
        }}
        className={cx('relative outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40', page ? 'overflow-x-clip' : 'overflow-auto')}
        style={page ? undefined : { maxHeight }}
      >
        <div ref={side.content} style={page ? side.style : undefined}>
        <div ref={inner} className="relative" onMouseOver={hl.over} onMouseLeave={hl.leave}>
          <span ref={hl.bar} aria-hidden className={cx(ROW_BAR, 'z-[35] bg-accent/[0.06]')}><span className="absolute inset-y-0 left-0 w-0.5 bg-accent" /></span>
          <table role="grid" aria-label={label} aria-rowcount={sorted.length + 1} className="border-collapse text-sm" style={{ tableLayout: 'fixed', width: total, minWidth: '100%' }}>
            <colgroup>
              {selectable && <col style={{ width: SELECT_W }} />}
              {shown.map((c) => <col key={c.key} style={{ width: widthOf(c) }} />)}
              {rowActions && <col style={{ width: ACTIONS_W }} />}
            </colgroup>
            <thead>
              <tr>
                {selectable && (
                  <th scope="col" className={cx(stickyHead, 'h-10 w-11 px-3 text-left', stickyFirst && 'left-0 z-40')} style={stickyFirst ? pinAt(0) : undefined}>
                    <CheckBox checked={allTicked} indeterminate={someTicked} label={allTicked ? 'Clear the selection' : 'Select every row'} onChange={(on) => setSelected(on ? new Set(ids) : new Set())} />
                  </th>
                )}
                {shown.map((c, i) => {
                  const on = sort?.key === c.key
                  const first = i === 0
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
                      draggable={reorderable}
                      onDragStart={(e) => { if (!reorderable) return; setDragKey(c.key); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.key) }}
                      onDragOver={(e) => { if (dragKey) { e.preventDefault(); setOverKey(c.key) } }}
                      onDrop={(e) => drop(e, c.key)}
                      onDragEnd={() => { setDragKey(null); setOverKey(null) }}
                      className={cx(stickyHead, 'relative h-10 px-3 text-xs font-medium', c.align === 'right' ? 'text-right' : 'text-left', stickyFirst && first && cx('z-40 bg-panel', stickyEdge), reorderable && 'cursor-grab', dragKey === c.key && 'opacity-40', overKey === c.key && dragKey !== c.key && 'before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:rounded-full before:bg-accent')}
                      style={stickyFirst && first ? pinAt(selectable ? SELECT_W : 0) : undefined}
                    >
                      {c.sortValue || (controlled && c.sortable) ? (
                        <button type="button" onClick={() => onSort(c.key)} aria-label={`Sort by ${c.header}`} className={cx('group/th inline-flex h-8 max-w-full cursor-pointer items-center gap-1 rounded-chip transition-colors', c.align === 'right' && 'flex-row-reverse', on ? 'text-ink' : 'text-muted hover:text-ink')}>
                          <span className="truncate">{c.header}</span>
                          <ArrowDown className={cx('size-3 flex-none transition-[transform,opacity] duration-200 motion-reduce:transition-none', on ? 'opacity-100' : 'opacity-0 group-hover/th:opacity-60', on && sort.dir === -1 && 'rotate-180')} aria-hidden />
                        </button>
                      ) : <span className="inline-flex h-8 items-center text-muted"><span className="truncate">{c.header}</span></span>}
                      {resizable && (
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Resize ${c.header}`}
                          aria-valuenow={widthOf(c)}
                          tabIndex={0}
                          draggable={false}
                          onPointerDown={(e) => startResize(c, e)}
                          onKeyDown={(e) => nudgeWidth(c, e)}
                          onDoubleClick={() => setWidths((w) => { const n = { ...w }; delete n[c.key]; return n })}
                          className="group/rs absolute -right-1 top-0 z-10 flex h-full w-2 cursor-col-resize touch-none items-center justify-center outline-none"
                        >
                          <span className="h-4 w-px bg-line transition-[height,background-color,width] duration-150 group-hover/rs:h-full group-hover/rs:w-0.5 group-hover/rs:bg-accent group-focus-visible/rs:h-full group-focus-visible/rs:w-0.5 group-focus-visible/rs:bg-accent" />
                        </span>
                      )}
                    </th>
                  )
                })}
                {rowActions && <th scope="col" className={cx(stickyHead, 'h-10 px-3')}><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="border-b border-line-soft" aria-hidden>
                  {selectable && <td className="px-3" style={{ height: ROW_HEIGHT[density] }}><div className="skeleton size-4" /></td>}
                  {shown.map((c, j) => <td key={c.key} className="px-3" style={{ height: ROW_HEIGHT[density] }}><div className="skeleton h-3" style={{ width: `${55 + ((i * 17 + j * 23) % 35)}%` }} /></td>)}
                  {rowActions && <td className="px-3"><div className="skeleton ml-auto h-6 w-16" /></td>}
                </tr>
              )) : items.map((x) => {
                const span = shown.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)
                if (x.kind === 'section') {
                  const list = rowsOfSection.get(x.key) ?? []
                  const heading = (
                    <>
                      {collapsibleSections && <ChevronRight className={cx('size-3.5 flex-none text-subtle transition-transform duration-150 motion-reduce:transition-none', x.open && 'rotate-90')} aria-hidden />}
                      <span className="truncate text-ink">{x.label}</span>
                      <span className="flex-none tabular font-normal text-subtle">{sectionCount(list.length)}</span>
                    </>
                  )
                  const label = collapsibleSections ? (
                    <button type="button" aria-expanded={x.open} onClick={() => toggleSection(x.key)} className="inline-flex h-9 min-w-0 max-w-full cursor-pointer items-center gap-2 px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60 sm:px-4">{heading}</button>
                  ) : <span className={cx(pinClass, 'left-0 inline-flex items-center gap-2 px-3 sm:px-4')} style={page ? PINNED : undefined}>{heading}</span>
                  // With totals on, a foldable heading shows the section's totals under the columns
                  if (collapsibleSections && hasTotals) {
                    return (
                      <tr key={`section-${x.key}`} role="row" className="border-b border-line-soft bg-panel">
                        {selectable && <td className="bg-panel" />}
                        {shown.map((c, i) => i === 0 ? (
                          <th key={c.key} scope="rowgroup" className={cx('h-9 overflow-hidden bg-panel p-0 text-left text-xs font-medium', stickyFirst && cx(pinClass, 'z-20', stickyEdge))} style={stickyFirst ? pinAt(selectable ? SELECT_W : 0) : undefined}>{label}</th>
                        ) : (
                          <td key={c.key} className={cx('h-9 overflow-hidden bg-panel px-3 text-xs font-medium text-ink-2', c.align === 'right' && 'tabular text-right')}>{c.total?.(list)}</td>
                        ))}
                        {rowActions && <td className="bg-panel" />}
                      </tr>
                    )
                  }

                  return (
                    <tr key={`section-${x.key}`} role="row" className="border-b border-line-soft">
                      <th scope="colgroup" colSpan={span} className="h-9 bg-panel p-0 text-left text-xs font-medium">{label}</th>
                    </tr>
                  )
                }

                const { row: r, id, index, depth } = x
                const on = depth === 0 && selected.has(id)
                const cellBg = on ? SELECTED_BG : 'bg-surface'
                return (
                  <tr
                    key={depth ? `${x.parent}/${id}` : id}
                    data-rid={id}
                    role="row"
                    aria-selected={selectable && depth === 0 ? on : undefined}
                    aria-level={expandable ? depth + 1 : undefined}
                    aria-expanded={x.under > 0 ? x.open : undefined}
                    onClick={onRowClick ? () => onRowClick(r) : undefined}
                    className={cx('group/row border-b border-line-soft last:border-b-0', onRowClick && 'cursor-pointer', on && SELECTED_BG)}
                    style={rowMargins}
                  >
                    {selectable && (
                      <td className={cx('px-3', stickyFirst && cx(pinClass, 'left-0 z-20', cellBg))} style={{ height: ROW_HEIGHT[density], ...(stickyFirst && page ? PINNED : null) }}>
                        {depth === 0 && <CheckBox checked={on} label={`Select row ${index + 1}`} onChange={(next, ev) => tick(index, next, ev.shiftKey)} />}
                      </td>
                    )}
                    {shown.map((c, i) => (
                      <td
                        key={c.key}
                        className={cx('overflow-hidden px-3 align-middle', c.align === 'right' && 'tabular text-right', stickyFirst && i === 0 && cx(pinClass, 'z-20', cellBg, stickyEdge))}
                        style={{ height: ROW_HEIGHT[density], ...(stickyFirst && i === 0 ? pinAt(selectable ? SELECT_W : 0) : null) }}
                      >
                        {i === 0 && expandable ? (
                          <span className="flex min-w-0 items-center gap-1">
                            {x.under > 0 ? (
                              <button
                                type="button"
                                aria-expanded={x.open}
                                aria-label={`${x.open ? 'Hide' : 'Show'} ${expandable.label(r)}`}
                                onClick={(e) => { e.stopPropagation(); toggleRow(id, !x.open) }}
                                className="grid size-6 flex-none cursor-pointer place-items-center rounded-full text-subtle transition-colors hover:bg-ink/5 hover:text-ink"
                              >
                                <ChevronRight className={cx('size-4 transition-transform duration-150 motion-reduce:transition-none', x.open && 'rotate-90')} aria-hidden />
                              </button>
                            ) : <span className={cx('flex-none', depth ? 'w-12' : 'w-6')} aria-hidden />}
                            <span className="min-w-0 flex-1">{c.cell(r, { density })}</span>
                          </span>
                        ) : c.cell(r, { density })}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <span className="inline-flex translate-x-1 opacity-60 transition-[opacity,translate] duration-150 group-hover/row:translate-x-0 group-hover/row:opacity-100 group-focus-within/row:translate-x-0 group-focus-within/row:opacity-100 motion-reduce:transition-none [@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100">{depth === 0 && rowActions(r)}</span>
                      </td>
                    )}
                  </tr>
                )
              })}
              {loadingMore && Array.from({ length: 3 }, (_, i) => (
                <tr key={`more-${i}`} className="border-b border-line-soft" aria-hidden>
                  {selectable && <td className="px-3" style={{ height: ROW_HEIGHT[density] }}><div className="skeleton size-4" /></td>}
                  {shown.map((c, j) => <td key={c.key} className="px-3" style={{ height: ROW_HEIGHT[density] }}><div className="skeleton h-3" style={{ width: `${50 + ((i * 19 + j * 29) % 40)}%` }} /></td>)}
                  {rowActions && <td className="px-3"><div className="skeleton ml-auto h-6 w-16" /></td>}
                </tr>
              ))}
            </tbody>
            {hasTotals && !loading && (
              <tfoot>
                <tr>
                  {selectable && <td className={cx('sticky z-30 bg-surface px-3 shadow-[0_-1px_0_var(--color-line)]', footBottom)} style={{ height: ROW_HEIGHT[density] }} />}
                  {shown.map((c, i) => (
                    <td key={c.key} className={cx('sticky z-30 overflow-hidden bg-surface px-3 text-sm font-medium shadow-[0_-1px_0_var(--color-line)]', footBottom, c.align === 'right' && 'tabular text-right')} style={{ height: ROW_HEIGHT[density] }}>
                      {c.total ? c.total(sorted) : i === 0 ? <span className="text-muted">Total</span> : null}
                    </td>
                  ))}
                  {rowActions && <td className={cx('sticky z-30 bg-surface shadow-[0_-1px_0_var(--color-line)]', footBottom)} />}
                </tr>
              </tfoot>
            )}
          </table>
          {more && <div ref={sentinel} aria-hidden className="h-px" />}
        </div>
        </div>
        {!loading && sorted.length === 0 && (
          <div className="px-4 py-6">
            {searching ? (
              <Empty tone="gray" live title="No rows match" action={<Button size="sm" onClick={() => search?.onChange('')}>Clear search</Button>}>Nothing matches “{search?.value}”.</Empty>
            ) : empty ?? <Empty tone="gray" title="Nothing to show">There are no rows yet.</Empty>}
          </div>
        )}
      </div>
      {/* On the page the scrollbar for sideways and the status line stay at the bottom of the window */}
      <div ref={foot} className={cx(page && 'sticky bottom-0 z-30 bg-surface')}>
      {page && <SideScrollBar scroll={side} />}
      {!loading && sorted.length > 0 && (serverMode || Number.isFinite(pageSize)) && (
        <div className="flex items-center justify-between gap-3 border-t border-line-soft bg-surface px-4 py-2 text-xs text-subtle sm:px-5" aria-live="polite">
          <span>Showing <span key={drawnTop} className="cycle-in inline-block font-medium tabular-nums text-ink-2">{drawnTop}</span> of {serverMode ? (totalCount ?? '…').toLocaleString() : sorted.length.toLocaleString()}{searching && !serverMode && ` (from ${rows.length})`}</span>
          {serverMode
            ? (more ? <Button size="sm" variant="ghost" loading={loadingMore} loadingLabel="Loading more rows" onClick={loadMore}><ArrowDown className="size-3.5" aria-hidden />Load more</Button> : <span>End of the list</span>)
            : (more ? <Button size="sm" variant="ghost" onClick={loadMore}><ArrowDown className="size-3.5" aria-hidden />Load {Math.min(pageSize, sorted.length - drawnTop)} more</Button> : <span>End of the list</span>)}
        </div>
      )}
      </div>
    </div>
  )
}

