import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ChangeEvent, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { addDays, addMonths, eachDayOfInterval, endOfMonth, format, getISODay, isWeekend, parseISO, startOfMonth } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { isoDate as iso, today } from '../lib/format'
import { cx } from './ui'
import SlideText from './SlideText'

/* ---------- Shared calendar styles: the day pickers and the date fields use the same look ---------- */

/** Popover panel of a calendar. */
export const calendarPanel = 'rounded-float bg-surface p-3 shadow-menu ring-1 ring-ink/10'
/** Weekday names, Monday first; Saturday and Sunday are tinted. */
export const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const
export const weekdayRow = 'mb-1 grid grid-cols-7 text-center text-xs font-medium uppercase tracking-wide text-faint'
/** Cells a month grid always has (six weeks), so every month's calendar has the same height. */
export const CALENDAR_CELLS = 42
/** Empty cells after the last day, filling the grid to six weeks. */
export const trailingBlanks = (leading: number, days: number): number => Math.max(0, CALENDAR_CELLS - leading - days)
/** Classes of one day cell. */
export function dayCellClass({ selectable, selected, weekend, cursor }: { selectable: boolean; selected: boolean; weekend: boolean; cursor: boolean }): string {
  return cx(
    'relative flex flex-col items-center justify-center rounded-control text-sm tabular transition-colors',
    !selectable && 'cursor-default text-line-strong',
    selectable && !selected && (weekend ? 'cursor-pointer text-bad hover:bg-bad-soft/70' : 'cursor-pointer text-ink hover:bg-line-soft'),
    weekend && !selected && 'weekend-cell bg-bad-soft/70',
    selected && 'bg-accent font-semibold text-on-accent',
    cursor && !selected && selectable && 'ring-1 ring-accent/50',
  )
}

/** The look of a date field's button; the range field (DateRangeField) has it too. */
export const dateTrigger =
  'flex h-8 cursor-pointer items-center gap-2 rounded-control border border-transparent bg-ink/[0.045] px-3 text-left outline-none transition-[background-color,box-shadow,border-color] duration-150 hover:bg-ink/[0.07] focus-visible:border-accent focus-visible:bg-field-bg focus-visible:ring-3 focus-visible:ring-accent/15 disabled:cursor-not-allowed disabled:bg-panel disabled:text-subtle aria-[invalid=true]:border-bad'

/** Width of a calendar panel. */
export const PANEL_WIDTH = 300
const GAP = 6

type PanelPosition = Pick<CSSProperties, 'left' | 'top' | 'bottom'>

/** Open state of a popover rendered on document.body, placed under its button (or above it when there is no room). */
export function useFloating(height: number, width = PANEL_WIDTH) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<PanelPosition | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  const place = useCallback(() => {
    const r = button.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - GAP
    const up = below < height && r.top - GAP > below
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8)
    setPos(up ? { left, bottom: window.innerHeight - r.top + GAP } : { left, top: r.bottom + GAP })
  }, [height, width])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const outside = (e: MouseEvent) => {
      const t = e.target as Node
      if (button.current?.contains(t) || panel.current?.contains(t)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', outside)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', outside)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }
  return { open, setOpen, close, pos, button, panel }
}

/** A stand-in for an input's change event, so a field's onChange reads `e.target.value`. */
export const changeEvent = (value: string) =>
  ({ target: { value }, currentTarget: { value } }) as unknown as ChangeEvent<HTMLInputElement>

/* ---------- Date field ---------- */

type DateInputProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange' | 'type'> & {
  /** yyyy-MM-dd, or '' for no date. */
  value: string
  /** Called like an input's onChange: `e.target.value` is yyyy-MM-dd, or '' after Clear. */
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  min?: string
  max?: string
  placeholder?: string
  /** date-fns pattern of the date shown on the field; a shorter one fits narrow cells. */
  displayFormat?: string
}

/**
 * Date field with the app's calendar instead of the browser's: click anywhere on it to open a month calendar
 * (Monday first, weekends tinted, today marked). Same value and onChange as `<input type="date">`. Days outside
 * `min`–`max` cannot be picked. Arrow keys move by day and week, Page Up / Page Down by month, Enter picks, Escape
 * closes; the month name switches to a month and year view.
 */
export function DateInput({ value, onChange, min, max, placeholder = 'Pick a date', displayFormat = 'EEE, d MMM yyyy', className, disabled, onKeyDown, ...rest }: DateInputProps) {
  const f = useFloating(360)
  const [view, setView] = useState<CalendarView>('days')
  const now = today()
  const inRange = (k: string) => (!min || k >= min) && (!max || k <= max)

  const show = () => {
    if (disabled) return
    setView('days')
    f.setOpen(true)
  }
  const pick = (k: string) => {
    if (k !== value) onChange(changeEvent(k))
    f.close()
  }

  function onPanelKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      // Closes only the calendar, not a dialog around it
      e.preventDefault()
      e.stopPropagation()
      if (view === 'months') setView('days')
      else f.close()
    } else if (e.key === 'Tab') {
      // Back to the field first, so Tab moves on to the next field instead of leaving the page
      f.close()
    }
  }

  const label = value ? format(parseISO(value), displayFormat) : null

  return (
    <>
      <button
        ref={f.button}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={f.open}
        onClick={() => (f.open ? f.close(false) : show())}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (e.defaultPrevented || f.open) return
          if (e.key === 'ArrowDown' || e.key === ' ') {
            e.preventDefault()
            show()
          }
        }}
        className={cx(dateTrigger, /(^|\s)w-/.test(className || '') ? '' : 'w-full', f.open && 'border-accent ring-3 ring-accent/15', className)}
        {...rest}
      >
        <CalendarDays className="size-4 flex-none text-subtle" aria-hidden />
        <span className={cx('min-w-0 flex-1 truncate text-sm font-normal', label ? 'text-ink' : 'text-subtle')}>{label ?? placeholder}</span>
      </button>

      {f.open && f.pos && createPortal(
        <div
          ref={f.panel}
          role="dialog"
          aria-label="Choose a date"
          className={cx('fade-in fixed z-[60] text-ink', calendarPanel)}
          style={{ ...f.pos, width: PANEL_WIDTH }}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={onPanelKey}
        >
          <DayCalendar value={value} min={min} max={max} onPick={pick} view={view} onViewChange={setView} />
          <CalendarFooter
            left={value ? <FooterButton onClick={() => { onChange(changeEvent('')); f.close() }}>Clear</FooterButton> : null}
            right={inRange(now) && value !== now ? <FooterButton onClick={() => pick(now)}>Today</FooterButton> : null}
          />
        </div>,
        document.body,
      )}
    </>
  )
}

/** What a day calendar shows: a month of days, or a year of months to jump to. */
export type CalendarView = 'days' | 'months'

interface DayCalendarProps {
  /** The picked day, yyyy-MM-dd, or ''. */
  value: string
  min?: string
  max?: string
  onPick: (day: string) => void
  /** Kept by the panel, so its Escape can go back from the months to the days before it closes. */
  view: CalendarView
  onViewChange: (view: CalendarView) => void
}

/**
 * A month of days with month arrows, focused when it mounts; the month name switches to a month and year view.
 * Arrow keys move by day and week, Page Up / Page Down by month, Enter picks.
 */
export function DayCalendar({ value, min, max, onPick, view, onViewChange: setView }: DayCalendarProps) {
  const now = today()
  const inRange = (k: string) => (!min || k >= min) && (!max || k <= max)
  const clamp = (k: string) => (min && k < min ? min : max && k > max ? max : k)
  const [cursor, setCursor] = useState(() => clamp(value || now))
  const grid = useRef<HTMLDivElement>(null)
  const uid = useId()
  const month = cursor.slice(0, 7)

  useEffect(() => {
    if (view === 'days') grid.current?.focus()
  }, [view])

  const days = eachDayOfInterval({ start: startOfMonth(parseISO(`${month}-01`)), end: endOfMonth(parseISO(`${month}-01`)) })
  const blanks = getISODay(days[0]!) - 1
  const monthStart = `${month}-01`
  const monthEnd = iso(endOfMonth(parseISO(monthStart)))
  const canPrev = !min || min < monthStart
  const canNext = !max || max > monthEnd
  const moveMonth = (n: number) => setCursor((c) => clamp(iso(addMonths(parseISO(c), n))))

  function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key]
    if (step) {
      e.preventDefault()
      const next = iso(addDays(parseISO(cursor), step))
      if (inRange(next)) setCursor(next)
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault()
      moveMonth(e.key === 'PageUp' ? -1 : 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (inRange(cursor)) onPick(cursor)
    }
  }

  if (view === 'months') {
    return (
      <MonthGridView
        value={month}
        min={min?.slice(0, 7)}
        max={max?.slice(0, 7)}
        autoFocus
        onPick={(m) => {
          // Same day in the chosen month, or its last day when the month is shorter
          const last = iso(endOfMonth(parseISO(`${m}-01`)))
          const same = `${m}-${cursor.slice(8)}`
          setCursor(clamp(same <= last ? same : last))
          setView('days')
        }}
      />
    )
  }

  return (
    <>
      <CalendarHeader
        title={format(parseISO(monthStart), 'MMMM yyyy')}
        onTitle={() => setView('months')}
        titleHint="Choose month and year"
        onPrev={canPrev ? () => moveMonth(-1) : undefined}
        onNext={canNext ? () => moveMonth(1) : undefined}
        prevLabel="Previous month"
        nextLabel="Next month"
      />
      <div ref={grid} role="grid" tabIndex={0} onKeyDown={onGridKey} aria-label={format(parseISO(monthStart), 'MMMM yyyy')} aria-activedescendant={`${uid}-${cursor}`} style={{ outline: 'none' }}>
        <div className={weekdayRow} role="row">
          {WEEKDAYS.map((d, i) => <span key={d} role="columnheader" className={cx(i >= 5 && 'text-bad')}>{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-0.5" role="row">
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {days.map((d) => {
            const k = iso(d)
            const can = inRange(k)
            const selected = k === value
            return (
              <button
                key={k}
                id={`${uid}-${k}`}
                type="button"
                role="gridcell"
                tabIndex={-1}
                aria-selected={selected}
                aria-label={format(d, 'EEEE d MMMM yyyy')}
                disabled={!can}
                onClick={() => onPick(k)}
                onMouseEnter={() => can && setCursor(k)}
                className={cx('h-9', dayCellClass({ selectable: can, selected, weekend: isWeekend(d), cursor: k === cursor }))}
              >
                <span className={cx(k === now && !selected && 'font-semibold text-accent')}>{format(d, 'd')}</span>
                {k === now && !selected && <span className="absolute bottom-1 size-1 rounded-full bg-accent" aria-hidden />}
              </button>
            )
          })}
          {Array.from({ length: trailingBlanks(blanks, days.length) }, (_, i) => <span key={`t${i}`} className="h-9" aria-hidden />)}
        </div>
      </div>
    </>
  )
}

/* ---------- Month field (month switcher) ---------- */

interface MonthPickerProps {
  /** yyyy-MM */
  value: string
  onChange: (month: string) => void
  max?: string
  min?: string
  children: ReactNode
  /** `plain` (default) shows `children` as they are; `field` draws the button as a form field, 36px tall with an edge. */
  variant?: 'plain' | 'field'
  className?: string
}

const monthField = 'h-9 cursor-pointer rounded-control px-3 text-left ring-1 ring-field transition-shadow hover:ring-ink/25'

/** Button that opens a month and year calendar; `children` is what the button shows. */
export function MonthPicker({ value, onChange, min, max, children, variant = 'plain', className }: MonthPickerProps) {
  const f = useFloating(260)
  return (
    <>
      <button
        ref={f.button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={f.open}
        aria-label="Choose month"
        onClick={() => (f.open ? f.close(false) : f.setOpen(true))}
        className={cx(variant === 'field' && monthField, className)}
      >
        {children}
      </button>
      {f.open && f.pos && createPortal(
        <div
          ref={f.panel}
          role="dialog"
          aria-label="Choose month"
          className={cx('pop-in fixed z-[60] text-ink', calendarPanel)}
          style={{ ...f.pos, width: PANEL_WIDTH }}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              f.close()
            } else if (e.key === 'Tab') {
              f.close()
            }
          }}
        >
          <MonthGridView
            value={value}
            min={min}
            max={max}
            autoFocus
            onPick={(m) => {
              if (m !== value) onChange(m)
              f.close()
            }}
          />
          <CalendarFooter
            left={null}
            right={(!max || today().slice(0, 7) <= max) && value !== today().slice(0, 7) ? (
              <FooterButton onClick={() => { onChange(today().slice(0, 7)); f.close() }}>This month</FooterButton>
            ) : null}
          />
        </div>,
        document.body,
      )}
    </>
  )
}

/* ---------- Pieces ---------- */

interface CalendarHeaderProps {
  title: string
  onTitle?: () => void
  titleHint?: string
  onPrev?: () => void
  onNext?: () => void
  prevLabel: string
  nextLabel: string
  /** Puts titles in order (the year) so a change slides toward the side it moved; without it the title just changes. */
  order?: number
}

function CalendarHeader({ title, onTitle, titleHint, onPrev, onNext, prevLabel, nextLabel, order }: CalendarHeaderProps) {
  const arrow = 'grid size-7 cursor-pointer place-items-center rounded-control text-ink-2 transition-[background-color,transform] duration-150 hover:bg-line-soft active:scale-95 disabled:cursor-default disabled:text-line-strong disabled:hover:bg-transparent disabled:active:scale-100'
  return (
    <div className="mb-2 flex items-center justify-between">
      <button type="button" aria-label={prevLabel} className={arrow} disabled={!onPrev} onClick={onPrev}>
        <ChevronLeft className="size-4" />
      </button>
      {onTitle ? (
        <button type="button" title={titleHint} onClick={onTitle} className="cursor-pointer rounded-chip px-2 py-0.5 text-sm font-semibold hover:bg-line-soft">
          {title}
        </button>
      ) : (
        <span className="text-sm font-semibold">{order === undefined ? title : <SlideText value={title} order={order} />}</span>
      )}
      <button type="button" aria-label={nextLabel} className={arrow} disabled={!onNext} onClick={onNext}>
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}

export function CalendarFooter({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="mt-2.5 flex h-8 items-center justify-between border-t border-line-soft pt-2.5 text-xs">
      <span>{left}</span>
      <span>{right}</span>
    </div>
  )
}

export function FooterButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="cursor-pointer rounded-chip px-1.5 py-0.5 font-medium text-accent hover:bg-accent-soft">
      {children}
    </button>
  )
}

interface MonthGridViewProps {
  /** yyyy-MM */
  value: string
  min?: string
  max?: string
  autoFocus?: boolean
  onPick: (month: string) => void
}

/** A year of months in a 3 × 4 grid with year arrows; months outside `min`–`max` cannot be picked. */
export function MonthGridView({ value, min, max, autoFocus, onPick }: MonthGridViewProps) {
  const [cursor, setCursor] = useState(value)
  const year = Number(cursor.slice(0, 4))
  const grid = useRef<HTMLDivElement>(null)
  const uid = useId()
  const thisMonth = today().slice(0, 7)
  const inRange = (m: string) => (!min || m >= min) && (!max || m <= max)
  const clamp = (m: string) => (min && m < min ? min : max && m > max ? max : m)
  useEffect(() => {
    if (autoFocus) grid.current?.focus()
  }, [autoFocus])
  // Year arrows keep the month, clamped to min–max, and keep keyboard focus on the months
  const toYear = (y: number) => {
    setCursor(clamp(`${y}-${cursor.slice(5)}`))
    grid.current?.focus()
  }

  const move = (n: number) => {
    const next = format(addMonths(parseISO(`${cursor}-01`), n), 'yyyy-MM')
    if (inRange(next)) setCursor(next)
  }
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 } as Record<string, number>)[e.key]
    if (step) {
      e.preventDefault()
      move(step)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPick(cursor)
    }
  }

  return (
    <>
      <CalendarHeader
        title={String(year)}
        onPrev={!min || Number(min.slice(0, 4)) < year ? () => toYear(year - 1) : undefined}
        onNext={!max || Number(max.slice(0, 4)) > year ? () => toYear(year + 1) : undefined}
        prevLabel="Previous year"
        nextLabel="Next year"
        order={year}
      />
      <div ref={grid} role="grid" tabIndex={0} onKeyDown={onKey} aria-label={String(year)} aria-activedescendant={`${uid}-${cursor}`} className="grid grid-cols-3 gap-1" style={{ outline: 'none' }}>
        {Array.from({ length: 12 }, (_, i) => {
          const m = `${year}-${String(i + 1).padStart(2, '0')}`
          const can = inRange(m)
          const selected = m === value
          return (
            <button
              key={m}
              id={`${uid}-${m}`}
              type="button"
              role="gridcell"
              tabIndex={-1}
              aria-selected={selected}
              disabled={!can}
              onClick={() => onPick(m)}
              onMouseEnter={() => can && setCursor(m)}
              className={cx(
                'h-10 rounded-item text-sm transition-[background-color,color,transform] duration-150 active:scale-[0.96] disabled:active:scale-100',
                !can && 'cursor-default text-ink-2 opacity-35',
                can && !selected && 'cursor-pointer text-ink hover:bg-line-soft',
                selected && 'bg-accent-soft font-semibold text-accent-ink',
                m === cursor && !selected && can && 'ring-1 ring-accent/50',
                m === thisMonth && !selected && 'font-semibold text-accent',
              )}
            >
              {format(parseISO(`${m}-01`), 'MMM')}
            </button>
          )
        })}
      </div>
    </>
  )
}
