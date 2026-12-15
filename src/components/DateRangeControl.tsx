import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, addMonths, addYears, differenceInCalendarDays, eachDayOfInterval, endOfMonth, endOfWeek, format, getISODay, isWeekend, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { CalendarClock, CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { PRESETS, PRESET_KEYS, PRESET_OPTIONS, type DateRange, type Preset, type PresetKey } from '../lib/dateRange'
import { isoDate, today } from '../lib/format'
import { useMediaQuery } from '../lib/useMediaQuery'
import { PillRow } from './Filters'
import Popover from './Popover'
import { Button, cx } from './ui'
import { MonthGridView, WEEKDAYS, dateTrigger, weekdayRow } from './DatePicker'
import { TimeGrids, TimeParts, useHourCycle } from './TimeParts'
import { formatDuration, formatTime, type HourCycle } from '../lib/time'

interface Options {
  /** The preset used until the person chooses one. */
  defaultPreset: PresetKey
  /** First month of the year (1 to 12) that quarters and the year follow, for a fiscal year. */
  startMonth?: number
  /** A range to start from; it becomes a preset when it matches one. */
  initial?: DateRange
  /** Called with the preset and the dates whenever the choice changes, such as to keep it in the page address. */
  onChange?: (preset: Preset, range: DateRange) => void
}

/**
 * A date range chosen by a preset or by two dates. A preset's dates are worked out on every render, so they follow a
 * change of `startMonth`.
 */
export function useDateRange({ defaultPreset, startMonth = 1, initial, onChange }: Options) {
  const initialPreset: Preset = initial ? PRESET_KEYS.find((k) => PRESETS[k](startMonth).join() === initial.join()) ?? 'custom' : defaultPreset
  const [preset, setPreset] = useState<Preset>(initialPreset)
  const [custom, setCustomRange] = useState<DateRange>(initial ?? PRESETS[defaultPreset](startMonth))
  const [from, to]: DateRange = preset === 'custom' ? custom : PRESETS[preset](startMonth)

  const setCustom = (f: string, t: string) => {
    setPreset('custom')
    setCustomRange([f, t])
    onChange?.('custom', [f, t])
  }
  const choosePreset = (p: Preset) => {
    if (p === 'custom') return setCustom(from, to)
    setPreset(p)
    onChange?.(p, PRESETS[p](startMonth))
  }
  // Clearing a date box keeps the date it had
  return { preset, from, to, choosePreset, setRange: setCustom, presetDates: (p: PresetKey) => PRESETS[p](startMonth), setFrom: (v: string) => { if (v) setCustom(v, to) }, setTo: (v: string) => { if (v) setCustom(from, v) }, isDefault: preset === defaultPreset }
}

export type DateRangeState = ReturnType<typeof useDateRange>

const presetLabel = (p: Preset) => PRESET_OPTIONS.find((o) => o.value === p)?.label ?? 'Custom'

/** "1–31 Oct 2026", "28 Sep – 4 Oct 2026" or "15 Dec 2025 – 14 Jan 2026": the parts both dates share are written once. */
export function rangeText(from: string, to: string): string {
  const a = parseISO(from)
  const b = parseISO(to)
  if (from === to) return format(a, 'd MMM yyyy')
  if (format(a, 'yyyy-MM') === format(b, 'yyyy-MM')) return `${format(a, 'd')}–${format(b, 'd MMM yyyy')}`
  if (format(a, 'yyyy') === format(b, 'yyyy')) return `${format(a, 'd MMM')} – ${format(b, 'd MMM yyyy')}`
  return `${format(a, 'd MMM yyyy')} – ${format(b, 'd MMM yyyy')}`
}

/**
 * The date range of a page or a panel as one button ("Last month · 1–31 Oct 2026") that opens the range calendar
 * (RangeCalendar) with the presets at the top.
 */
export default function DateRangeControl({ range }: { range: DateRangeState }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const label = range.preset === 'custom' ? rangeText(range.from, range.to) : `${presetLabel(range.preset)} · ${rangeText(range.from, range.to)}`
  const close = () => { setOpen(false); button.current?.focus() }
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Dates: ${label}`}
        onClick={() => setOpen(!open)}
        className={cx('inline-flex h-8 max-w-full flex-none cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium transition-[translate,scale,box-shadow,background-color,color] duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] max-sm:h-11 motion-reduce:transition-none motion-reduce:hover:translate-y-0', open ? 'bg-accent-soft text-accent-ink ring-1 ring-accent/20' : 'bg-field-bg text-ink shadow-pill ring-1 ring-ink/10 hover:shadow-card hover:ring-ink/20')}
      >
        <CalendarDays className="size-4 flex-none" aria-hidden />
        <span className="min-w-0 truncate tabular">{label}</span>
        <ChevronDown className={cx('size-3.5 flex-none text-subtle transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-180')} aria-hidden />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={button} label="Choose dates" width={624} padded={false}>
        {open && (
          <RangeCalendar
            from={range.from}
            to={range.to}
            preset={range.preset === 'custom' ? null : range.preset}
            presets={PRESET_KEYS.map((k) => ({ key: k, label: presetLabel(k), dates: range.presetDates(k) }))}
            onApply={(from, to, preset) => {
              if (preset) range.choosePreset(preset as PresetKey)
              else range.setRange(from, to)
              close()
            }}
            onCancel={close}
          />
        )}
      </Popover>
    </>
  )
}

interface DateRangeFieldProps {
  /** yyyy-MM-dd, or '' for none. */
  from: string
  /** yyyy-MM-dd, or '' for none (an open end when `endOptional`). */
  to: string
  onChange: (from: string, to: string) => void
  min?: string
  max?: string
  /** The range can be applied with a start day only: the end stays empty. */
  endOptional?: boolean
  /** The start day cannot change (a record that has started); a click picks the end day. */
  startLocked?: boolean
  placeholder?: string
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

/** What a range field shows: the dates, the start alone ("From 1 Oct 2026"), or nothing. */
function fieldText(from: string, to: string): string | null {
  if (from && to) return rangeText(from, to)
  if (from) return `From ${format(parseISO(from), 'd MMM yyyy')}`
  if (to) return `Until ${format(parseISO(to), 'd MMM yyyy')}`
  return null
}

/**
 * A start and an end date in a form or a filter panel, as one field that opens the range calendar (RangeCalendar).
 * It looks like the date field (DateInput) and changes only on Apply.
 */
export function DateRangeField({ from, to, onChange, min, max, endOptional, startLocked, placeholder = 'Pick the dates', disabled, className, 'aria-label': ariaLabel }: DateRangeFieldProps) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const text = fieldText(from, to)
  const close = () => { setOpen(false); button.current?.focus() }
  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}: ${text ?? placeholder}` : undefined}
        onClick={() => setOpen(!open)}
        className={cx(dateTrigger, /(^|\s)w-/.test(className || '') ? '' : 'w-full', open && 'border-accent ring-3 ring-accent/15', className)}
      >
        <CalendarDays className="size-4 flex-none text-subtle" aria-hidden />
        <span className={cx('min-w-0 flex-1 truncate text-sm font-normal tabular', text ? 'text-ink' : 'text-subtle')}>{text ?? placeholder}</span>
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={button} label="Choose dates" width={624} padded={false}>
        {open && (
          <RangeCalendar
            from={from}
            to={to}
            min={min}
            max={max}
            endOptional={endOptional}
            startLocked={startLocked}
            onApply={(f, t) => { onChange(f, t); close() }}
            onCancel={close}
          />
        )}
      </Popover>
    </>
  )
}

/** A moment as shown in a range: "Thu 1 Jan, 3:00 AM". */
const momentText = (at: string, cycle: HourCycle) => `${format(parseISO(at), 'EEE d MMM')}, ${formatTime(at.slice(11), cycle)}`

interface DateTimeRangeFieldProps {
  /** Start, yyyy-MM-ddTHH:mm (with :ss when `seconds`), or ''. */
  from: string
  /** End, after the start, or ''. */
  to: string
  onChange: (from: string, to: string) => void
  /** Earliest day, yyyy-MM-dd. */
  min?: string
  /** Latest day, yyyy-MM-dd. */
  max?: string
  /** Minutes between the minute marks (default 5). Any minute can be typed. */
  step?: number
  seconds?: boolean
  /** 24-hour or 12-hour time; by default the `HourCycleProvider`'s, or 24. */
  hourCycle?: HourCycle
  placeholder?: string
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

/**
 * A start and an end moment, each a day and a time, as one field, such as 1 Jan 3:00 AM to 4 Jan 12:00 PM. It opens the
 * range calendar with a time on Start and on End: the days are picked on the months, each time typed in its card or
 * picked on the hour and minute grids under the months, for the side that is chosen. The end must be after the start.
 * Nothing changes until Apply.
 */
export function DateTimeRangeField({ from, to, onChange, min, max, step = 5, seconds = false, hourCycle, placeholder = 'Pick a start and an end', disabled, className, 'aria-label': ariaLabel }: DateTimeRangeFieldProps) {
  const cycle = useHourCycle(hourCycle)
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const text = from && to ? `${momentText(from, cycle)} – ${momentText(to, cycle)}` : from ? `From ${momentText(from, cycle)}` : null
  const length = from && to ? formatDuration(secondsBetween(from, to)) : null
  const close = () => { setOpen(false); button.current?.focus() }
  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}: ${text ?? placeholder}` : undefined}
        onClick={() => setOpen(!open)}
        className={cx(dateTrigger, /(^|\s)w-/.test(className || '') ? '' : 'w-full', open && 'border-accent ring-3 ring-accent/15', className)}
      >
        <CalendarClock className="size-4 flex-none text-subtle" aria-hidden />
        <span className={cx('min-w-0 flex-1 truncate text-sm font-normal tabular', text ? 'text-ink' : 'text-subtle')}>{text ?? placeholder}</span>
        {length && <span className="flex-none text-xs text-subtle">{length}</span>}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={button} label="Choose a start and an end" width={624} padded={false}>
        {open && (
          <RangeCalendar
            from={from.slice(0, 10)}
            to={to.slice(0, 10)}
            min={min}
            max={max}
            time={{ hourCycle: cycle, seconds, step, from: from.slice(11), to: to.slice(11) }}
            onApply={(f, t, _preset, times) => {
              if (times) onChange(`${f}T${times[0]}`, `${t}T${times[1]}`)
              close()
            }}
            onCancel={close}
          />
        )}
      </Popover>
    </>
  )
}

interface RangeCalendarProps {
  /** yyyy-MM-dd, or '' for none. */
  from: string
  to: string
  /** Quick choices above the calendar, each with its dates. */
  presets?: readonly { key: string; label: string; dates: DateRange }[]
  /** The preset the range was set with, null for picked dates. */
  preset?: string | null
  min?: string
  max?: string
  endOptional?: boolean
  startLocked?: boolean
  /** Adds a time to the start and the end day: parts in Start and End, and the hour and minute grids under the months. */
  time?: RangeTime
  /** `times` is the start and end time when `time` is set. */
  onApply: (from: string, to: string, preset: string | null, times?: readonly [string, string]) => void
  onCancel: () => void
}

interface RangeTime {
  hourCycle: HourCycle
  seconds: boolean
  /** Minutes between the minute marks. */
  step: number
  /** The start and end times the calendar opens with, HH:mm (HH:mm:ss with `seconds`), or ''. */
  from: string
  to: string
}

/** Seconds from one yyyy-MM-ddTHH:mm moment to another. */
const secondsBetween = (a: string, b: string) => Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 1000)

interface Draft {
  preset: string | null
  from: string | null
  /** Null while the end day is still to be picked (or left open). */
  to: string | null
}

/** The date a click in the range calendar sets. */
type Side = 'from' | 'to'

/** The first day of the month `n` months from a month's first day. */
const addMonth = (month: string, n: number) => isoDate(addMonths(parseISO(month), n))

/** The first day of the month of a day, yyyy-MM-dd. */
const monthOf = (day: string) => isoDate(startOfMonth(parseISO(day)))

/** The first days of the left and right months, the right one always after the left. */
type Panels = readonly [string, string]

/** The months a range opens on: the start's month on the left, the end's on the right (the next month when they share one). */
function rangePanels(from: string, to: string | null): Panels {
  const left = monthOf(from)
  const right = to ? monthOf(to) : left
  return [left, right > left ? right : isoDate(addMonths(parseISO(left), 1))]
}

/** Puts a month on one side, moving the other side when it would no longer be after the left. */
function placePanel([left, right]: Panels, i: number, month: string): Panels {
  if (i === 0) return [month, right > month ? right : isoDate(addMonths(parseISO(month), 1))]
  return [left < month ? left : isoDate(addMonths(parseISO(month), -1)), month]
}

/**
 * The calendar of every date range: two months side by side (one on a phone), Monday first. The left month opens on the
 * start's month and the right on the end's month (the month after the start when they share one or there is no end);
 * each side turns on its own and the right always stays after the left. Above the months, Start and
 * End show both dates and which one a click sets; either can be chosen there. The calendar opens on Start, or on End
 * when the start is set and the end is empty or the start is locked. A click on Start sets the start day and moves on to
 * End, and clears the end when it falls before the new start. A click on End sets the end day; a day before the start becomes the new start, with the end still to
 * be picked. The days between are shaded, also while the pointer moves over a day to pick. Presets, when given, fill
 * both days. Nothing changes until Apply; Cancel, Escape or a click outside leave the range as it was. Days outside
 * `min`–`max` cannot be picked.
 *
 * The focus moves to the start day when the calendar opens, so Escape closes the calendar and not a dialog around it.
 * Arrow keys move by day and week, Page Up / Page Down by month (with Shift by year), Home / End to the start and end of
 * the week; Enter or Space picks the day.
 *
 * A month's name opens a year of months to jump to; the chosen month takes the place of the one clicked. Escape there
 * goes back to the days.
 */
function RangeCalendar({ from, to, presets, preset = null, min, max, endOptional, startLocked, time, onApply, onCancel }: RangeCalendarProps) {
  // The start and end times, kept apart from the days so a new day keeps its time
  const [times, setTimes] = useState<[string, string]>(() => [
    time?.from || (time?.seconds ? '00:00:00' : '00:00'),
    time?.to || (time?.seconds ? '23:59:59' : '23:59'),
  ])
  const setTime = (s: Side, v: string) => v && setTimes((t) => (s === 'from' ? [v, t[1]] : [t[0], v]))
  const two = useMediaQuery('(min-width: 640px)')
  const [draft, setDraft] = useState<Draft>({ preset, from: from || null, to: to || null })
  const [hover, setHover] = useState<string | null>(null)
  const [side, setSide] = useState<Side>(from && (startLocked || !to) ? 'to' : 'from')
  const clamp = (day: string) => (min && day < min ? min : max && day > max ? max : day)
  // The day the keyboard is on
  const [cursor, setCursor] = useState(() => clamp(from || to || today()))
  // The left and right months shown; on a phone only the left one
  const [panels, setPanels] = useState<Panels>(() => rangePanels(cursor, to ? clamp(to) : null))
  const grids = useRef<HTMLDivElement>(null)
  // The shown month (0 or 1) whose name opened the months view, or null while the days are shown
  const [choosing, setChoosing] = useState<number | null>(null)
  // The cursor's day takes the focus after the render that shows it: when the calendar opens and after a key moved it
  const focusCursor = useRef(true)
  useEffect(() => {
    if (!focusCursor.current) return
    focusCursor.current = false
    grids.current?.querySelector<HTMLButtonElement>(`[data-day="${cursor}"]`)?.focus()
  }, [cursor, panels, choosing])

  const months = two ? panels : [panels[0]]
  /** The side (0 or 1) that shows a day, or -1. */
  const panelOf = (day: string) => months.indexOf(monthOf(day))
  const shown = (day: string) => panelOf(day) >= 0
  const place = (i: number, month: string) => setPanels((p) => placePanel(p, i, month))

  const selectable = (day: string) => (!min || day >= min) && (!max || day <= max) && !(startLocked && draft.from && day < draft.from)
  const pick = (day: string) => {
    if (!selectable(day)) return
    // On End, a day before the start begins a new range; on Start, the end stays when it is not before the new start
    if (side === 'from' || !draft.from || day < draft.from) {
      setDraft({ preset: null, from: day, to: side === 'from' && draft.to && draft.to >= day ? draft.to : null })
      setSide('to')
      return
    }

    setDraft({ preset: null, from: draft.from, to: day })
  }
  const choosePreset = (key: string) => {
    const p = presets?.find((x) => x.key === key)
    if (!p) return
    setDraft({ preset: key, from: p.dates[0], to: p.dates[1] })
    setSide('from')
    setCursor(p.dates[0])
    setPanels(rangePanels(p.dates[0], p.dates[1]))
  }
  /** Moves the keyboard to a day, turning the months so it shows. */
  const moveTo = (day: string) => {
    const next = clamp(day)
    focusCursor.current = true
    setCursor(next)
    setHover(next)
    // The side the keyboard was on turns to the day's month
    if (!shown(next)) place(Math.max(0, panelOf(cursor)), monthOf(next))
  }
  const gridKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = parseISO(cursor)
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(d, -1),
      ArrowRight: () => addDays(d, 1),
      ArrowUp: () => addDays(d, -7),
      ArrowDown: () => addDays(d, 7),
      PageUp: () => (e.shiftKey ? addYears(d, -1) : addMonths(d, -1)),
      PageDown: () => (e.shiftKey ? addYears(d, 1) : addMonths(d, 1)),
      Home: () => startOfWeek(d, { weekStartsOn: 1 }),
      End: () => endOfWeek(d, { weekStartsOn: 1 }),
    }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    moveTo(isoDate(move()))
  }
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    // Closes this panel only, not a dialog or panel it was opened from
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      if (choosing === null) return onCancel()
      focusCursor.current = true
      setChoosing(null)
    }
  }
  /** Shows the picked month where the clicked one was, with the keyboard on its first day that can be picked. */
  const jumpTo = (picked: string) => {
    const first = parseISO(`${picked}-01`)
    focusCursor.current = true
    place(choosing ?? 0, isoDate(first))
    setCursor(clamp(isoDate(first)))
    setChoosing(null)
  }

  // The shaded days follow the day under the pointer: as the new start while Start is chosen, as the end while End is
  const preview = hover && selectable(hover) ? hover : null
  const start = side === 'from' && preview && (!draft.to || preview <= draft.to) ? preview : draft.from
  const end = side === 'to' && start && preview && preview >= start ? preview : draft.to
  const days = draft.from && draft.to ? differenceInCalendarDays(parseISO(draft.to), parseISO(draft.from)) + 1 : null
  const startAt = draft.from && time ? `${draft.from}T${times[0]}` : null
  const endAt = draft.to && time ? `${draft.to}T${times[1]}` : null
  const span = startAt && endAt ? secondsBetween(startAt, endAt) : null
  const canApply = !!draft.from && (draft.to !== null || !!endOptional) && (span === null || span > 0)
  // The day reached with Tab: the cursor, or the first day shown when the arrows turned the months away from it
  const tabDay = shown(cursor) ? cursor : months[0]

  const sideDate = (s: Side) => {
    const day = s === 'from' ? draft.from : draft.to
    if (day) return format(parseISO(day), 'EEE, d MMM yyyy')
    return s === 'to' && endOptional && draft.from ? 'No end date' : 'Choose a day'
  }

  return (
    <div className="flex flex-col" onKeyDown={keys}>
      {presets && presets.length > 0 && (
        <div className="border-b border-line-soft px-4 py-3">
          <PillRow label="Presets" bare value={draft.preset ?? ''} onChange={choosePreset} options={presets.map((p) => ({ key: p.key, label: p.label }))} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 px-4 pt-3" role="group" aria-label="Date a click sets">
        {(['from', 'to'] as const).map((s) => {
          const locked = s === 'from' && !!startLocked && !!draft.from
          const on = side === s
          const look = cx(
            'flex min-w-0 flex-col items-start rounded-control border px-3 py-1.5 text-left transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none',
            on ? 'border-accent bg-accent-soft ring-3 ring-accent/15' : 'cursor-pointer border-line-soft hover:bg-line-soft',
            locked && 'cursor-not-allowed bg-panel',
          )
          const heading = <span className={cx('text-xs font-medium', on ? 'text-accent-ink' : 'text-subtle')}>{s === 'from' ? 'Start' : 'End'}</span>
          const date = <span className={cx('w-full truncate text-sm tabular', (s === 'from' ? draft.from : draft.to) ? 'text-ink' : 'text-subtle', locked && 'text-subtle')}>{sideDate(s)}</span>
          if (time) {
            // With a time the card holds the time parts, so the card is not a button itself
            return (
              <div key={s} className={look} onClick={() => setSide(s)}>
                <button type="button" aria-pressed={on} onClick={() => setSide(s)} className="flex w-full cursor-pointer flex-col items-start text-left outline-none focus-visible:underline">
                  {heading}
                  {date}
                </button>
                <TimeParts
                  value={times[s === 'from' ? 0 : 1]}
                  onChange={(v) => setTime(s, v)}
                  hourCycle={time.hourCycle}
                  seconds={time.seconds}
                  label={s === 'from' ? 'Start time' : 'End time'}
                  invalid={s === 'to' && span !== null && span <= 0}
                  className="text-sm"
                />
              </div>
            )
          }
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              disabled={locked}
              title={locked ? 'The start cannot change' : undefined}
              onClick={() => setSide(s)}
              className={look}
            >
              {heading}
              {date}
            </button>
          )
        })}
      </div>
      {choosing !== null ? (
        <div className="mx-auto w-full max-w-xs px-4 py-3">
          <MonthGridView
            value={(months[choosing] ?? months[0]).slice(0, 7)}
            min={min?.slice(0, 7)}
            max={max?.slice(0, 7)}
            autoFocus
            onPick={jumpTo}
          />
        </div>
      ) : (
        <div ref={grids} className={cx('grid gap-6 px-4 py-3', two && 'grid-cols-2')} onKeyDown={gridKeys}>
          {months.map((m, i) => (
            <MonthGrid
              key={m}
              month={m}
              start={start}
              end={end}
              tabDay={tabDay}
              selectable={selectable}
              onPick={pick}
              onHover={setHover}
              onFocusDay={setCursor}
              // The right side cannot turn back onto the left one, nor the left forward onto the right one
              onPrev={i === 0 || addMonth(m, -1) > months[0] ? () => place(i, addMonth(m, -1)) : undefined}
              onNext={i === months.length - 1 || addMonth(m, 1) < months[1] ? () => place(i, addMonth(m, 1)) : undefined}
              prevLabel={i === 1 ? 'Right: previous month' : 'Previous month'}
              nextLabel={i === 0 && months.length > 1 ? 'Left: next month' : 'Next month'}
              onTitle={() => setChoosing(i)}
            />
          ))}
        </div>
      )}
      {time && choosing === null && (
        <div className="grid grid-cols-2 gap-6 border-t border-line-soft px-4 py-3">
          {(['from', 'to'] as const).map((s) => (
            <div key={s} role="group" aria-label={s === 'from' ? 'Start time grids' : 'End time grids'}>
              <p className="mb-1 text-xs font-medium text-ink-2">{s === 'from' ? 'Start time' : 'End time'}</p>
              <TimeGrids
                layout="row"
                value={times[s === 'from' ? 0 : 1]}
                onPick={(v) => setTime(s, v)}
                hourCycle={time.hourCycle}
                seconds={time.seconds}
                step={time.step}
              />
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-2.5">
        <span className="text-sm text-subtle" aria-live="polite">
          {time && startAt && endAt ? (span! > 0
            ? <><span className="font-medium text-ink tabular">{momentText(startAt, time.hourCycle)} – {momentText(endAt, time.hourCycle)}</span> · {formatDuration(span!)}</>
            : 'The end is not after the start')
          : draft.from && draft.to ? <><span className="font-medium text-ink tabular">{rangeText(draft.from, draft.to)}</span> · {days} {days === 1 ? 'day' : 'days'}</>
            : draft.from && endOptional ? <><span className="font-medium text-ink tabular">From {format(parseISO(draft.from), 'd MMM yyyy')}</span> · no end date, or choose the end day</>
              : draft.from ? 'Choose the end day' : 'Choose the start day'}
        </span>
        <div className="flex items-center gap-2">
          {endOptional && draft.from && draft.to && <Button size="sm" variant="ghost" onClick={() => setDraft({ ...draft, preset: null, to: null })}>No end date</Button>}
          <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button size="sm" variant="primary" disabled={!canApply} onClick={() => draft.from && onApply(draft.from, draft.to ?? '', draft.preset, time ? times : undefined)}>Apply</Button>
        </div>
      </div>
    </div>
  )
}

interface MonthGridProps {
  /** The first day of the month, yyyy-MM-dd. */
  month: string
  start: string | null
  /** The end day, or the day under the pointer while the end is being picked. */
  end: string | null
  /** The one day reached with Tab; the others are reached with the arrow keys. */
  tabDay: string
  selectable: (day: string) => boolean
  onPick: (day: string) => void
  onHover: (day: string | null) => void
  onFocusDay: (day: string) => void
  onPrev?: () => void
  onNext?: () => void
  /** Opens the months view from the month's name. */
  onTitle: () => void
  prevLabel: string
  nextLabel: string
}

const arrow = 'grid size-8 cursor-pointer place-items-center rounded-full text-ink-2 transition-[background-color,transform] duration-150 hover:bg-line-soft active:scale-95'

/** One month in rows of weeks: Monday first, the shaded days as a band, the start and end days as filled circles, today marked. */
function MonthGrid({ month, start, end, tabDay, selectable, onPick, onHover, onFocusDay, onPrev, onNext, onTitle, prevLabel, nextLabel }: MonthGridProps) {
  const first = parseISO(month)
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) })
  const blanks = getISODay(first) - 1
  const now = today()
  const lastDay = isoDate(endOfMonth(first))
  // The month's cells (empty before the 1st and after the last day) in rows of seven
  const cells: (Date | null)[] = [...Array.from({ length: blanks }, () => null), ...days]
  while (cells.length % 7) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7))
  return (
    <div onMouseLeave={() => onHover(null)}>
      <div className="mb-2 flex items-center justify-between">
        {onPrev ? <button type="button" aria-label={prevLabel} className={arrow} onClick={onPrev}><ChevronLeft className="size-4" /></button> : <span className="size-8" />}
        <button type="button" title="Choose month and year" onClick={onTitle} className="cursor-pointer rounded-chip px-2 py-0.5 text-sm font-semibold hover:bg-line-soft">
          <span id={`range-${month}`}>{format(first, 'MMMM yyyy')}</span>
        </button>
        {onNext ? <button type="button" aria-label={nextLabel} className={arrow} onClick={onNext}><ChevronRight className="size-4" /></button> : <span className="size-8" />}
      </div>
      <div role="grid" aria-labelledby={`range-${month}`}>
        <div className={weekdayRow} role="row">
          {WEEKDAYS.map((d, i) => <span key={d} role="columnheader" className={cx(i >= 5 && 'text-bad')}>{d}</span>)}
        </div>
        <div className="flex flex-col gap-y-1">
          {weeks.map((week, w) => (
            <div key={w} role="row" className="grid grid-cols-7">
              {week.map((d, col) => {
                if (!d) return <span key={`b${col}`} role="gridcell" className="h-9" />
                const k = isoDate(d)
                const inBand = !!start && !!end && k >= start && k <= end && start !== end
                const edge = k === start || k === end
                const can = selectable(k)
                return (
                  <span
                    key={k}
                    role="gridcell"
                    aria-selected={edge}
                    className={cx(
                      'flex h-9 items-center justify-center',
                      inBand && 'bg-accent-soft',
                      inBand && (k === start || col === 0 || d.getDate() === 1) && 'rounded-l-full',
                      inBand && (k === end || col === 6 || k === lastDay) && 'rounded-r-full',
                    )}
                  >
                    <button
                      type="button"
                      data-day={k}
                      tabIndex={k === tabDay ? 0 : -1}
                      aria-label={format(d, 'EEEE d MMMM yyyy')}
                      aria-disabled={!can || undefined}
                      onClick={() => onPick(k)}
                      onMouseEnter={() => onHover(k)}
                      onFocus={() => { onFocusDay(k); onHover(k) }}
                      className={cx(
                        'relative grid size-9 place-items-center rounded-full text-sm tabular outline-none transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none',
                        !can ? 'cursor-default text-line-strong'
                          : edge ? 'cursor-pointer bg-accent font-semibold text-on-accent'
                            : inBand ? 'cursor-pointer text-accent-ink hover:bg-accent/15'
                              : isWeekend(d) ? 'cursor-pointer text-bad hover:bg-bad-soft/70' : 'cursor-pointer text-ink hover:bg-line-soft',
                      )}
                    >
                      <span className={cx(k === now && !edge && can && 'font-semibold text-accent')}>{format(d, 'd')}</span>
                      {k === now && !edge && <span className="absolute bottom-1 size-1 rounded-full bg-accent" aria-hidden />}
                    </button>
                  </span>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
