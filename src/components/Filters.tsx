import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { cx } from './ui'

/**
 * The pieces of a list's filters: the button, a row of exclusive choices, and the chips that show what is on. They know
 * nothing about what is filtered.
 */

/** The sliders icon: its two knobs swap sides when the button is hovered or the panel is open. */
function SlidersIcon({ swapped }: { swapped: boolean }) {
  const knob = 'transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none'
  return (
    <svg viewBox="0 0 16 16" className="size-4 flex-none" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
      <path d="M2 4.5h12M2 11.5h12" />
      <circle cx="5.5" cy="4.5" r="2" fill="currentColor" stroke="none" className={cx(knob, swapped ? 'translate-x-[5px]' : 'group-hover/fbtn:translate-x-[5px]')} />
      <circle cx="10.5" cy="11.5" r="2" fill="currentColor" stroke="none" className={cx(knob, swapped ? '-translate-x-[5px]' : 'group-hover/fbtn:-translate-x-[5px]')} />
    </svg>
  )
}

interface FiltersButtonProps {
  open: boolean
  /** How many filters are on; the number pops in beside the label when it changes. */
  count: number
  onClick: () => void
  /** The ref of the button, for the panel that hangs from it. */
  buttonRef?: RefObject<HTMLButtonElement | null>
}

/** The "Filters" button: soft accent while the panel is open, with the animated icon and the count of filters on. */
export function FiltersButton({ open, count, onClick, buttonRef }: FiltersButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      data-shortcut="filters"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={cx('group/fbtn inline-flex h-8 flex-none cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium transition-[translate,scale,box-shadow,background-color,color] duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] max-sm:h-11 motion-reduce:transition-none motion-reduce:hover:translate-y-0', open ? 'bg-accent-soft text-accent-ink ring-1 ring-accent/20' : 'bg-field-bg text-ink shadow-pill ring-1 ring-ink/10 hover:shadow-card hover:ring-ink/20')}
    >
      <SlidersIcon swapped={open} />
      Filters
      {count > 0 && <span key={count} className="pop-in grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-accent px-1 text-xs font-semibold tabular-nums text-on-accent">{count}</span>}
    </button>
  )
}

interface PillOption<T extends string> {
  key: T
  label: string
  /** How many rows this choice would show; it ticks over when it changes. */
  n?: number
}

interface Mark {
  left: number
  top: number
  width: number
  height: number
  slide: boolean
}

/**
 * The place of the chosen choice inside a container, for a shape that slides to it: the container (`box`) holds the
 * choices, and the chosen one has aria-pressed="true". The shape is placed without a slide the first time, and keeps
 * following when the choices wrap differently after a resize.
 */
export function useSelectionMark(deps: readonly unknown[]) {
  const box = useRef<HTMLDivElement>(null)
  const [mark, setMark] = useState<Mark | null>(null)
  const measure = useCallback(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!el) {
      setMark(null)
      return
    }
    setMark((m) => ({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, slide: m !== null }))
  }, [])
  useLayoutEffect(measure, [...deps, measure])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])
  return { box, mark }
}

/** The shape that slides to the chosen choice (see `useSelectionMark`): give it the colors and the corner. */
export function MarkShape({ mark, className }: { mark: Mark | null; className?: string }) {
  if (!mark) return null
  return (
    <span
      aria-hidden
      className={cx('pointer-events-none absolute z-0 bg-accent-soft', mark.slide && 'transition-[left,top,width,height] duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none', className ?? 'rounded-full')}
      style={{ left: mark.left, top: mark.top, width: mark.width, height: mark.height } as CSSProperties}
    />
  )
}

/**
 * Left and Right (and Home and End) move the focus between the buttons of a row of choices, so a long row does not take a
 * Tab per choice to cross. Put it on the element that holds the buttons.
 */
export function moveAmongButtons(e: ReactKeyboardEvent<HTMLElement>) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
  const at = all.indexOf(document.activeElement as HTMLButtonElement)
  if (at < 0) return
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : e.key === 'ArrowLeft' ? Math.max(0, at - 1) : Math.min(all.length - 1, at + 1)
  e.preventDefault()
  all[next]!.focus()
}

interface PillRowProps<T extends string> {
  label: string
  value: T
  options: readonly PillOption<T>[]
  onChange: (key: T) => void
  /** Without the visible label (the group is named for screen readers); for a row under a heading of its own. */
  bare?: boolean
}

/**
 * A labeled row of exclusive choices as outlined pills. The chosen one is marked by one soft accent shape that slides
 * to it (with a small overshoot), also when the row wraps differently after the panel is resized. A pill lifts a pixel
 * on hover and shrinks on press; its count rises in when it changes. Left and Right move between the pills.
 */
export function PillRow<T extends string>({ label, value, options, onChange, bare }: PillRowProps<T>) {
  const { box, mark } = useSelectionMark([value, options.length])
  return (
    <div className="flex flex-col gap-1.5" role="group" aria-label={label}>
      {!bare && <span className="text-xs font-medium text-subtle">{label}</span>}
      <div ref={box} className="relative flex flex-wrap gap-1.5" onKeyDown={moveAmongButtons}>
        <MarkShape mark={mark} />
        {options.map((o) => {
          const on = o.key === value
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.key)}
              className={cx(
                'relative z-10 inline-flex h-7 flex-none cursor-pointer items-center gap-1.5 rounded-pill px-3 text-sm ring-1 ring-inset transition-[color,box-shadow,transform,background-color] duration-150 hover:-translate-y-px active:translate-y-0 active:scale-95 max-sm:h-9 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
                on ? 'font-medium text-accent-ink ring-transparent' : 'text-ink-2 ring-ink/10 hover:bg-ink/[0.04] hover:text-ink hover:ring-ink/25',
              )}
            >
              {o.label}
              {o.n !== undefined && <span key={o.n} className={cx('cycle-in inline-block text-xs tabular-nums', on ? 'text-accent-ink/70' : 'text-subtle')}>{o.n}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface AppliedFiltersProps<K extends string> {
  items: readonly { key: K; text: string }[]
  onRemove: (key: K) => void
  onClear: () => void
}

/** The filters that are on, as chips: they pop in one after another, shrink away when removed, and "Clear all" turns its arrow. */
export function AppliedFilters<K extends string>({ items, onRemove, onClear }: AppliedFiltersProps<K>) {
  const [leaving, setLeaving] = useState<ReadonlySet<K>>(new Set())
  const remove = (key: K) => {
    setLeaving((s) => new Set(s).add(key))
    window.setTimeout(() => {
      onRemove(key)
      setLeaving((s) => {
        const n = new Set(s)
        n.delete(key)
        return n
      })
    }, 150)
  }
  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="Filters that are on">
      {items.map((x, i) => (
        <li key={x.key} className={cx('inline-flex h-7 items-center gap-0.5 rounded-pill bg-accent-soft pl-3 pr-1 text-sm font-medium text-accent-ink', leaving.has(x.key) ? 'pop-out' : 'pop-in')} style={{ animationDelay: leaving.has(x.key) ? undefined : `${i * 45}ms` }}>
          {x.text}
          <button type="button" aria-label={`Remove ${x.text}`} onClick={() => remove(x.key)} className="group/x grid size-5 cursor-pointer place-items-center rounded-pill transition-[background-color,transform] duration-150 hover:bg-accent/15 active:scale-90">
            <X className="size-3 transition-transform duration-200 group-hover/x:rotate-90 motion-reduce:transition-none" aria-hidden />
          </button>
        </li>
      ))}
      {items.length > 1 && (
        <li>
          <button type="button" onClick={onClear} className="group/clear inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-pill px-2.5 text-xs font-medium text-subtle transition-colors hover:text-ink">
            <RotateCcw className="size-3.5 transition-transform duration-500 ease-out group-hover/clear:-rotate-[360deg] motion-reduce:transition-none" aria-hidden />Clear all
          </button>
        </li>
      )}
    </ul>
  )
}

/**
 * The panel's footer: how many rows match (the number rises in when it changes) and a clear button. `noun` names what
 * is counted, in the plural.
 */
export function FilterSummary({ shown, total, noun = 'items', onClear, canClear, children }: { shown: number; total: number; noun?: string; onClear: () => void; canClear: boolean; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between pt-1">
      <span className="text-xs text-subtle" aria-live="polite">
        Showing <span key={shown} className="cycle-in inline-block font-medium tabular-nums text-ink-2">{shown}</span> of {total} {noun}{children}
      </span>
      <button type="button" disabled={!canClear} onClick={onClear} className="group/clear inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-pill px-2.5 text-xs font-medium text-subtle transition-colors hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:text-subtle">
        <RotateCcw className={cx('size-3.5 transition-transform duration-500 ease-out motion-reduce:transition-none', canClear && 'group-hover/clear:-rotate-[360deg]')} aria-hidden />Clear all
      </button>
    </div>
  )
}
