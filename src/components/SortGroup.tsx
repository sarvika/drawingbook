import { useRef, useState } from 'react'
import { useEscapeClears, useFoldAll } from '../lib/shortcutHelp'
import { ArrowDown, ArrowUp, ChevronDown, ChevronsDownUp, ChevronsUpDown, RotateCcw, type LucideIcon } from 'lucide-react'
import { MarkShape, PillRow, moveAmongButtons, useSelectionMark } from './Filters'
import Popover from './Popover'
import { cx } from './ui'

/** The sort icon: its two arrows move apart on hover, and cross over while the panel is open. */
function SortIcon({ open }: { open: boolean }) {
  const arrow = 'transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none'
  return (
    <svg viewBox="0 0 16 16" className="size-4 flex-none" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g className={cx(arrow, open ? 'translate-y-[2px]' : 'group-hover/sbtn:-translate-y-[2px]')}><path d="M5 13V3M2.5 5.5 5 3l2.5 2.5" /></g>
      <g className={cx(arrow, open ? '-translate-y-[2px]' : 'group-hover/sbtn:translate-y-[2px]')}><path d="M11 3v10M8.5 10.5 11 13l2.5-2.5" /></g>
    </svg>
  )
}

interface SortChoice<K extends string> {
  key: K
  label: string
  /** What the list shows first: [as it is, reversed], for example ["A to Z", "Z to A"]. */
  order: readonly [string, string]
}

interface GroupChoice<G extends string> {
  key: G
  label: string
  icon: LucideIcon
}

/** The group tiles: one soft shape with an outline slides to the chosen tile; a tile lifts on hover and its icon hops. */
function GroupTiles<G extends string>({ groups, group, onGroup }: { groups: readonly GroupChoice<G>[]; group: G; onGroup: (g: G) => void }) {
  const tiles = useSelectionMark([group])
  return (
    <div ref={tiles.box} role="group" aria-label="Group by" className="row-in relative grid grid-cols-3 gap-2" style={{ animationDelay: '60ms' }} onKeyDown={moveAmongButtons}>
      <MarkShape mark={tiles.mark} className="rounded-item ring-1 ring-inset ring-accent/40" />
      {groups.map((g) => (
        <button key={g.key} type="button" aria-pressed={group === g.key} onClick={() => onGroup(g.key)} className={cx('group/tile relative z-10 flex cursor-pointer flex-col items-center gap-1.5 rounded-item px-1 py-2.5 text-xs ring-1 ring-inset transition-[color,box-shadow,transform,background-color] duration-150 hover:-translate-y-px active:translate-y-0 active:scale-95 max-sm:py-3 motion-reduce:transition-none motion-reduce:hover:translate-y-0', group === g.key ? 'font-medium text-accent-ink ring-transparent' : 'text-ink-2 ring-ink/10 hover:bg-ink/[0.04] hover:text-ink hover:ring-ink/25')}>
          <g.icon className={cx('size-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-hover/tile:-translate-y-0.5 group-hover/tile:scale-110 motion-reduce:transition-none', group === g.key && 'scale-110')} aria-hidden />{g.label}
        </button>
      ))}
    </div>
  )
}

interface SortGroupProps<K extends string, G extends string> {
  sorts: readonly SortChoice<K>[]
  sort: K
  reverse: boolean
  onSort: (key: K, reverse: boolean) => void
  groups?: readonly GroupChoice<G>[]
  group?: G
  onGroup?: (group: G) => void
  /** The page's usual grouping: Escape, with nothing open, goes back to it. */
  defaultGroup?: G
  /** The view is the default one: the button shows no dot and Reset is off. */
  isDefault: boolean
  onReset: () => void
  /**
   * Fold and unfold the sections; offered while the list is grouped. `nested` when the sections have rows that open
   * too, and each press folds or unfolds one level.
   */
  sections?: { fold: () => void; unfold: () => void; nested?: boolean } | null
}

/**
 * The "Sort & group" button of a list and its panel. The panel stays open while you change things and the list follows
 * at once: sort chips, a direction switch (with the order in words), group tiles, Reset and Done. A dot on the button
 * says the view is not the default one. The panel is drawn on the page body so a card that clips its content does not
 * cut it; Escape closes it and returns the focus to the button. With the panel closed, Escape sets the grouping back to
 * `defaultGroup`.
 */
export default function SortGroup<K extends string, G extends string>({ sorts, sort, reverse, onSort, groups, group, onGroup, defaultGroup, isDefault, onReset, sections }: SortGroupProps<K, G>) {
  const [open, setOpen] = useState(false)
  useFoldAll(sections ? { expand: sections.unfold, collapse: sections.fold } : null)
  const button = useRef<HTMLButtonElement>(null)
  useEscapeClears(!open && !!onGroup && defaultGroup !== undefined && group !== defaultGroup, () => onGroup?.(defaultGroup!))
  const current = sorts.find((s) => s.key === sort)

  return (
    <>
      <button
        ref={button}
        type="button"
        data-shortcut="sort"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cx('group/sbtn relative inline-flex h-8 flex-none cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium transition-[translate,scale,box-shadow,background-color,color] duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] max-sm:h-11 motion-reduce:transition-none motion-reduce:hover:translate-y-0', open ? 'bg-accent-soft text-accent-ink ring-1 ring-accent/20' : 'bg-field-bg text-ink shadow-pill ring-1 ring-ink/10 hover:shadow-card hover:ring-ink/20')}
      >
        <SortIcon open={open} />Sort &amp; group
        <ChevronDown className={cx('size-3.5 transition-transform duration-200 motion-reduce:transition-none', open ? 'rotate-180' : 'text-subtle')} aria-hidden />
        {!isDefault && <span key={`${sort}${reverse}${group}`} className="pop-in absolute -right-1 -top-1 size-2.5 rounded-full bg-accent ring-2 ring-surface"><span className="sr-only">Changed from the default</span></span>}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={button} label="Sort and group" width={304}>
          <div className="flex items-center justify-between pb-2">
            <span className="text-sm font-semibold text-ink">Sort</span>
            <div className="relative flex rounded-control bg-tonal p-0.5" role="group" aria-label="Order" onKeyDown={moveAmongButtons}>
              <span aria-hidden className="absolute left-0.5 top-0.5 size-6 rounded-[6px] bg-field-bg shadow-pill transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none max-sm:size-8" style={{ transform: `translateX(${reverse ? '100%' : '0'})` }} />
              {([{ r: false, Icon: ArrowDown, label: current?.order[0] }, { r: true, Icon: ArrowUp, label: current?.order[1] }] as const).map((d) => (
                <button key={String(d.r)} type="button" title={d.label} aria-label={d.label} aria-pressed={reverse === d.r} onClick={() => onSort(sort, d.r)} className={cx('relative z-10 grid size-6 cursor-pointer place-items-center transition-colors duration-150 max-sm:size-8', reverse === d.r ? 'text-ink' : 'text-subtle hover:text-ink')}>
                  <d.Icon key={reverse === d.r ? 'on' : 'off'} className={cx('size-3.5', reverse === d.r && (d.r ? 'nudge-up' : 'nudge-down'))} aria-hidden />
                </button>
              ))}
            </div>
          </div>
          <div className="row-in">
            <PillRow bare label="Sort by" value={sort} onChange={(k) => onSort(k, false)} options={sorts.map((s) => ({ key: s.key, label: s.label }))} />
          </div>
          {current && <p key={`${sort}-${reverse}`} className="cycle-in pt-2 text-xs text-subtle" aria-live="polite">{reverse ? current.order[1] : current.order[0]}</p>}

          {groups && group !== undefined && onGroup && (
            <>
              <div className="pb-2 pt-4 text-sm font-semibold text-ink">Group by</div>
              <GroupTiles groups={groups} group={group} onGroup={onGroup} />
              {sections && (
                <div className="pop-in flex items-center gap-1 pt-2">
                  <button type="button" onClick={sections.fold} className="group/fold inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control px-2 text-xs font-medium text-subtle transition-colors hover:bg-ink/6 hover:text-ink"><ChevronsDownUp className="size-3.5 transition-transform duration-200 group-hover/fold:scale-y-75 motion-reduce:transition-none" aria-hidden />{sections.nested ? 'Fold a level' : 'Fold all'}</button>
                  <button type="button" onClick={sections.unfold} className="group/fold inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control px-2 text-xs font-medium text-subtle transition-colors hover:bg-ink/6 hover:text-ink"><ChevronsUpDown className="size-3.5 transition-transform duration-200 group-hover/fold:scale-y-125 motion-reduce:transition-none" aria-hidden />{sections.nested ? 'Unfold a level' : 'Unfold all'}</button>
                </div>
              )}
            </>
          )}

          <div className="mt-3 flex items-center justify-between pt-1">
            <button type="button" disabled={isDefault} onClick={onReset} className="group/reset inline-flex h-7 cursor-pointer items-center gap-1.5 text-xs font-medium text-subtle transition-colors hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:text-subtle"><RotateCcw className={cx('size-3.5 transition-transform duration-500 ease-out motion-reduce:transition-none', !isDefault && 'group-hover/reset:-rotate-[360deg]')} aria-hidden />Reset</button>
            <button type="button" onClick={() => { setOpen(false); button.current?.focus() }} className="h-7 cursor-pointer rounded-control bg-primary px-3 text-sm font-medium text-on-primary shadow-pill transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 active:scale-95 max-sm:h-9 motion-reduce:transition-none motion-reduce:hover:translate-y-0">Done</button>
          </div>
      </Popover>
    </>
  )
}
