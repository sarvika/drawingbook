import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ChangeEvent, type KeyboardEvent } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarClock, Clock } from 'lucide-react'
import { today } from '../lib/format'
import { DAY_SECONDS, formatDuration, formatTime, fromSeconds, nowTime, timeInRange, toSeconds, type HourCycle } from '../lib/time'
import { CalendarFooter, DayCalendar, FooterButton, changeEvent, dateTrigger, type CalendarView } from './DatePicker'
import Popover from './Popover'
import { TimeGrids, TimeParts, partsField, useHourCycle } from './TimeParts'
import { Button, cx } from './ui'

type TriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange' | 'type'>

const fieldWidth = (className: string | undefined): string => (/(^|\s)w-/.test(className || '') ? '' : 'w-full')
const openRing = 'border-accent ring-3 ring-accent/15'
/** The parts at the top of a panel: the field look, a size up. */
const panelParts = cx(partsField, 'h-10 text-base')

/** Open state of a field's panel, with the field's button to return the focus to. */
function useTrigger(disabled?: boolean) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const close = () => {
    setOpen(false)
    button.current?.focus()
  }
  const toggle = () => (open ? setOpen(false) : !disabled && setOpen(true))
  return { open, setOpen, close, toggle, button }
}

/* ---------- Time field ---------- */

type TimeInputProps = TriggerProps & {
  /** HH:mm (HH:mm:ss with `seconds`) in 24-hour time, or '' for no time. */
  value: string
  /** Called like an input's onChange: `e.target.value` is HH:mm (or HH:mm:ss), or '' after Clear. */
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  /** Earliest time that can be picked, HH:mm or HH:mm:ss. */
  min?: string
  /** Latest time that can be picked, HH:mm or HH:mm:ss. */
  max?: string
  /** Minutes between the minute marks in the panel, at least 5 (default 5). Any minute can be typed. */
  step?: number
  /** Adds seconds: a seconds part and grid, and HH:mm:ss values. */
  seconds?: boolean
  placeholder?: string
  /** 24-hour or 12-hour time; by default the `HourCycleProvider`'s, or 24. */
  hourCycle?: HourCycle
}

/**
 * Time field with the app's panel instead of the browser's. Same value and onChange as `<input type="time">`. The
 * panel has the time as parts to type in, and every hour, the minute marks and (with `seconds`) the second marks as
 * grids side by side, all in view without scrolling. Each change applies at once; picking a minute (or a second, with `seconds`)
 * closes the panel, as does Enter on a part. Times outside `min`–`max` cannot be picked.
 */
export function TimeInput({ value, onChange, min, max, step = 5, seconds = false, placeholder = 'Pick a time', hourCycle, className, disabled, ...rest }: TimeInputProps) {
  const cycle = useHourCycle(hourCycle)
  const t = useTrigger(disabled)
  const now = nowTime(seconds)
  const set = (v: string) => v !== value && onChange(changeEvent(v))
  const label = value ? formatTime(value, cycle) : null
  const invalid = !!value && !timeInRange(value, min, max)

  return (
    <>
      <button
        ref={t.button}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={t.open}
        onClick={t.toggle}
        className={cx(dateTrigger, fieldWidth(className), t.open && openRing, className)}
        {...rest}
      >
        <Clock className="size-4 flex-none text-subtle" aria-hidden />
        <span className={cx('min-w-0 flex-1 truncate text-sm font-normal tabular', label ? 'text-ink' : 'text-subtle')}>{label ?? placeholder}</span>
      </button>
      <Popover open={t.open} onClose={() => t.setOpen(false)} anchor={t.button} label="Choose a time" width={seconds ? 460 : 360}>
        {t.open && (
          <>
            <div className={panelParts}>
              <Clock className="size-4 flex-none text-subtle" aria-hidden />
              <TimeParts value={value} onChange={set} hourCycle={cycle} seconds={seconds} label="Time" invalid={invalid} autoFocus onEnter={t.close} />
            </div>
            <div className="mt-3">
              <TimeGrids
                value={value}
                hourCycle={cycle}
                seconds={seconds}
                step={step}
                min={min}
                max={max}
                onPick={(v, part) => {
                  set(v)
                  if (part === (seconds ? 'second' : 'minute')) t.close()
                }}
              />
            </div>
            <CalendarFooter
              left={value ? <FooterButton onClick={() => { onChange(changeEvent('')); t.close() }}>Clear</FooterButton> : null}
              right={timeInRange(now, min, max) && value !== now ? <FooterButton onClick={() => { set(now); t.close() }}>Now</FooterButton> : null}
            />
          </>
        )}
      </Popover>
    </>
  )
}

/* ---------- Time typed in place ---------- */

interface TimeSegmentInputProps {
  /** HH:mm (HH:mm:ss with `seconds`) in 24-hour time, or '' while a part is empty. */
  value: string
  /** Called like an input's onChange: `e.target.value` is the time once every part is set, or ''. */
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  /** Earliest valid time; an earlier one marks the field invalid. */
  min?: string
  /** Latest valid time; a later one marks the field invalid. */
  max?: string
  /** Minutes ↑ and ↓ move the minutes by (default 1). */
  step?: number
  /** Adds a seconds part; the value is then HH:mm:ss. */
  seconds?: boolean
  /** 24-hour parts (00–23), or 12-hour parts (1–12) with AM/PM; by default the `HourCycleProvider`'s, or 24. */
  hourCycle?: HourCycle
  disabled?: boolean
  id?: string
  className?: string
  'aria-label'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
}

/**
 * Time typed into hour, minute (and second) parts, with no panel. Digits fill a part and move on to the next one; ↑ and
 * ↓ change the focused part, ← and → move between parts, Backspace empties a part, `a` and `p` set AM or PM. A time
 * outside `min`–`max` marks the field invalid instead of being refused, so typing is never blocked.
 */
export function TimeSegmentInput({ value, onChange, min, max, step = 1, seconds = false, hourCycle, disabled, id, className, 'aria-label': ariaLabel, 'aria-invalid': ariaInvalid }: TimeSegmentInputProps) {
  const cycle = useHourCycle(hourCycle)
  const invalid = ariaInvalid === true || ariaInvalid === 'true' || (!!value && !timeInRange(value, min, max))
  return (
    <div id={id} className={cx(partsField, disabled && 'pointer-events-none bg-panel text-subtle', fieldWidth(className), className)}>
      <Clock className="size-4 flex-none text-subtle" aria-hidden />
      <TimeParts value={value} onChange={(v) => onChange(changeEvent(v))} hourCycle={cycle} seconds={seconds} step={step} invalid={invalid} disabled={disabled} label={ariaLabel} />
    </div>
  )
}

/* ---------- Time range on one day ---------- */

type TimeRangeFieldProps = TriggerProps & {
  /** Start, HH:mm (HH:mm:ss with `seconds`), or ''. */
  from: string
  /** End, after the start; `24:00` is the end of the day. Or ''. */
  to: string
  onChange: (from: string, to: string) => void
  /** Earliest start. */
  min?: string
  /** Latest end. */
  max?: string
  /** Minutes in each block of the day timeline: 15 (default), 30 or 60. Any time can be typed. */
  step?: 15 | 30 | 60
  seconds?: boolean
  placeholder?: string
  /** 24-hour or 12-hour time; by default the `HourCycleProvider`'s, or 24. */
  hourCycle?: HourCycle
}

/** A time as shown, with the end of the day (24:00) as 24:00 or 12:00 AM. */
const showTime = (time: string, cycle: HourCycle) => (toSeconds(time) >= DAY_SECONDS ? (cycle === 12 ? '12:00 AM' : '24:00') : formatTime(time, cycle))

/**
 * A start and an end time on one day as one field, like the date range field. The panel shows the day as a timeline of
 * blocks, six hours to a row; a click sets the start, a second click the end, and the time between is shaded, also
 * while the pointer moves. Start and End above the timeline show both times, which one a click sets, and take a typed
 * time to the minute (or second). Nothing changes until Apply.
 */
export function TimeRangeField({ from, to, onChange, min, max, step = 15, seconds = false, placeholder = 'Pick times', hourCycle, className, disabled, ...rest }: TimeRangeFieldProps) {
  const cycle = useHourCycle(hourCycle)
  const t = useTrigger(disabled)
  const label = from ? `${showTime(from, cycle)} – ${to ? showTime(to, cycle) : '…'}` : null
  const length = from && to ? formatDuration(toSeconds(to) - toSeconds(from)) : null

  return (
    <>
      <button
        ref={t.button}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={t.open}
        onClick={t.toggle}
        className={cx(dateTrigger, fieldWidth(className), t.open && openRing, className)}
        {...rest}
      >
        <Clock className="size-4 flex-none text-subtle" aria-hidden />
        <span className={cx('min-w-0 flex-1 truncate text-sm font-normal tabular', label ? 'text-ink' : 'text-subtle')}>{label ?? placeholder}</span>
        {length && <span className="flex-none text-xs text-subtle">{length}</span>}
      </button>
      <Popover open={t.open} onClose={() => t.setOpen(false)} anchor={t.button} label="Choose a start and an end time" width={500} padded={false}>
        {t.open && (
          <DayTimeline
            from={from}
            to={to}
            min={min}
            max={max}
            step={step}
            seconds={seconds}
            cycle={cycle}
            onApply={(a, b) => {
              if (a !== from || b !== to) onChange(a, b)
              t.close()
            }}
            onCancel={t.close}
          />
        )}
      </Popover>
    </>
  )
}

interface DayTimelineProps {
  from: string
  to: string
  min?: string
  max?: string
  step: 15 | 30 | 60
  seconds: boolean
  cycle: HourCycle
  onApply: (from: string, to: string) => void
  onCancel: () => void
}

type Side = 'from' | 'to'

function DayTimeline({ from, to, min, max, step, seconds, cycle, onApply, onCancel }: DayTimelineProps) {
  const block = step * 60
  const perHour = 3600 / block
  const perRow = 6 * perHour
  const [draft, setDraft] = useState<{ from: number | null; to: number | null }>({ from: from ? toSeconds(from) : null, to: to ? toSeconds(to) : null })
  const [side, setSide] = useState<Side>(from && !to ? 'to' : 'from')
  const [hover, setHover] = useState<number | null>(null)
  const lo = min ? toSeconds(min) : 0
  const hi = max ? toSeconds(max) : DAY_SECONDS
  const blocks = Array.from({ length: DAY_SECONDS / block }, (_, i) => i * block)
  const [cursor, setCursor] = useState(() => {
    const at = draft.from ?? Math.max(lo, Math.floor(toSeconds(nowTime()) / block) * block)
    return Math.min(at - (at % block), DAY_SECONDS - block)
  })
  const grid = useRef<HTMLDivElement>(null)
  const focusCursor = useRef(false)
  useEffect(() => {
    if (!focusCursor.current) return
    focusCursor.current = false
    grid.current?.querySelector<HTMLButtonElement>(`[data-at="${cursor}"]`)?.focus()
  }, [cursor])

  /** Whether a block has any time within `min`–`max`. */
  const can = (b: number) => b < hi && b + block > lo
  const pick = (b: number) => {
    if (!can(b)) return
    const start = Math.max(b, lo)
    if (side === 'from' || draft.from === null || b + block <= draft.from) {
      setDraft({ from: start, to: side === 'from' && draft.to !== null && draft.to > start ? draft.to : null })
      setSide('to')
      return
    }
    setDraft({ from: draft.from, to: Math.min(b + block, hi) })
  }

  // The shaded blocks follow the pointer: as the new start while Start is chosen, as the end while End is
  const preview = hover !== null && can(hover) ? hover : null
  const start = side === 'from' && preview !== null && (draft.to === null || preview < draft.to) ? preview : draft.from
  const end = side === 'to' && start !== null && preview !== null && preview + block > start ? preview + block : draft.to
  const ok = draft.from !== null && draft.to !== null && draft.to > draft.from
  const text = (s: number) => showTime(fromSeconds(s, seconds), cycle)

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const n = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -perRow, ArrowDown: perRow } as Record<string, number>)[e.key]
    if (!n) return
    e.preventDefault()
    const next = cursor + n * block
    if (next < 0 || next >= DAY_SECONDS) return
    focusCursor.current = true
    setCursor(next)
    setHover(next)
  }

  const hourLabel = (h: number) => (cycle === 12 ? `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}` : String(h).padStart(2, '0'))

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-2 gap-2 px-4 pt-3" role="group" aria-label="Time a click sets">
        {(['from', 'to'] as const).map((s) => {
          const on = side === s
          const value = draft[s]
          return (
            <div
              key={s}
              onClick={() => setSide(s)}
              className={cx(
                'flex min-w-0 cursor-pointer flex-col items-start rounded-control border px-3 py-1.5 transition-[background-color,border-color,box-shadow] duration-150',
                on ? 'border-accent bg-accent-soft ring-3 ring-accent/15' : 'border-line-soft hover:bg-line-soft',
              )}
            >
              <button type="button" aria-pressed={on} onClick={() => setSide(s)} className={cx('cursor-pointer text-xs font-medium outline-none focus-visible:underline', on ? 'text-accent-ink' : 'text-subtle')}>
                {s === 'from' ? 'Start' : 'End'}
              </button>
              <TimeParts
                value={value === null ? '' : fromSeconds(value, seconds)}
                onChange={(v) => setDraft((d) => ({ ...d, [s]: v ? toSeconds(v) : null }))}
                hourCycle={cycle}
                seconds={seconds}
                label={s === 'from' ? 'Start time' : 'End time'}
                invalid={s === 'to' && value !== null && draft.from !== null && value <= draft.from}
                className="text-sm"
              />
            </div>
          )
        })}
      </div>

      <div ref={grid} className="flex flex-col gap-2 px-4 py-3" role="grid" aria-label="Day" onKeyDown={onKey} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: 4 }, (_, row) => (
          <div key={row} role="row" className="grid grid-cols-6 gap-1">
            {Array.from({ length: 6 }, (_, col) => {
              const h = row * 6 + col
              return (
                <div key={h} className="min-w-0">
                  <div className="mb-0.5 text-[11px] tabular text-faint" aria-hidden>{hourLabel(h)}</div>
                  <div className="flex">
                    {blocks.slice(h * perHour, (h + 1) * perHour).map((b) => {
                      const inBand = start !== null && end !== null && b + block > start && b < end
                      const edge = (start !== null && b <= start && start < b + block) || (end !== null && b < end && end <= b + block)
                      const enabled = can(b)
                      return (
                        <button
                          key={b}
                          type="button"
                          role="gridcell"
                          data-at={b}
                          tabIndex={b === cursor ? 0 : -1}
                          aria-label={`${text(b)} to ${text(Math.min(b + block, DAY_SECONDS))}`}
                          aria-selected={inBand}
                          aria-disabled={!enabled || undefined}
                          onClick={() => pick(b)}
                          onMouseEnter={() => setHover(b)}
                          onFocus={() => { setCursor(b); setHover(b) }}
                          className={cx(
                            'h-7 min-w-0 flex-1 border-r-2 border-surface outline-none transition-colors first:rounded-l-control last:rounded-r-control last:border-r-0 focus-visible:ring-2 focus-visible:ring-accent/60',
                            !enabled ? 'cursor-default bg-panel'
                              : edge && inBand ? 'cursor-pointer bg-accent'
                                : inBand ? 'cursor-pointer bg-accent/30 hover:bg-accent/45'
                                  : 'cursor-pointer bg-ink/[0.06] hover:bg-ink/[0.12]',
                          )}
                        />
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-2.5">
        <span className="text-sm text-subtle" aria-live="polite">
          {ok ? <><span className="font-medium text-ink tabular">{text(draft.from!)} – {text(draft.to!)}</span> · {formatDuration(draft.to! - draft.from!)}</>
            : draft.from !== null && draft.to !== null ? 'The end is not after the start'
              : draft.from !== null ? 'Choose the end' : 'Choose the start'}
        </span>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button size="sm" variant="primary" disabled={!ok} onClick={() => ok && onApply(fromSeconds(draft.from!, seconds), fromSeconds(draft.to!, seconds))}>Apply</Button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Date and time ---------- */

type DateTimeInputProps = TriggerProps & {
  /** yyyy-MM-ddTHH:mm (with :ss when `seconds`), or '' for none. */
  value: string
  /** Called like an input's onChange: `e.target.value` is yyyy-MM-ddTHH:mm, or '' after Clear. */
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  /** Earliest moment, yyyy-MM-ddTHH:mm. */
  min?: string
  /** Latest moment, yyyy-MM-ddTHH:mm. */
  max?: string
  /** Minutes between the minute marks, at least 5 (default 5). */
  step?: number
  seconds?: boolean
  placeholder?: string
  /** date-fns pattern of the date on the field; the time follows it in the hour cycle. */
  dateFormat?: string
  /** 24-hour or 12-hour time; by default the `HourCycleProvider`'s, or 24. */
  hourCycle?: HourCycle
}

/**
 * Date and time as one field, with the same value and onChange as `<input type="datetime-local">`. The panel has the
 * month calendar with the time panel beside it: parts to type in over the hour, minute and second grids. Picking a day
 * keeps the time; picking a minute (or a second, with `seconds`) closes the panel. Without a time, a day starts at
 * 00:00.
 */
export function DateTimeInput({ value, onChange, min, max, step = 5, seconds = false, placeholder = 'Pick a date and time', dateFormat = 'EEE, d MMM yyyy', hourCycle, className, disabled, ...rest }: DateTimeInputProps) {
  const cycle = useHourCycle(hourCycle)
  const t = useTrigger(disabled)
  const [view, setView] = useState<CalendarView>('days')
  const day = value.slice(0, 10)
  const time = value.slice(11)
  const [draftDay, setDraftDay] = useState(day)
  const label = value ? `${format(parseISO(day), dateFormat)}, ${formatTime(time, cycle)}` : null
  const now = `${today()}T${nowTime(seconds)}`
  const minDay = min?.slice(0, 10)
  const maxDay = max?.slice(0, 10)
  const inRange = (v: string) => (!min || v >= min) && (!max || v <= max)
  const set = (v: string) => v !== value && onChange(changeEvent(v))
  const zero = seconds ? '00:00:00' : '00:00'
  // The day a time goes with: the picked one, or today (or the nearest allowed day)
  const shownDay = draftDay || day || (minDay && today() < minDay ? minDay : maxDay && today() > maxDay ? maxDay : today())
  /** The time bounds on a day: `min`'s time on its first day, `max`'s on its last. */
  const bounds = (d: string) => ({ min: d === minDay ? min?.slice(11) : undefined, max: d === maxDay ? max?.slice(11) : undefined })
  /** A day and a time as a value, the time moved into the day's bounds. */
  const fit = (d: string, tm: string) => {
    const b = bounds(d)
    const s = toSeconds(tm)
    const clamped = b.min && s < toSeconds(b.min) ? toSeconds(b.min) : b.max && s > toSeconds(b.max) ? toSeconds(b.max) : s
    return `${d}T${fromSeconds(clamped, seconds)}`
  }

  return (
    <>
      <button
        ref={t.button}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={t.open}
        onClick={() => {
          setView('days')
          setDraftDay(day)
          t.toggle()
        }}
        className={cx(dateTrigger, fieldWidth(className), t.open && openRing, className)}
        {...rest}
      >
        <CalendarClock className="size-4 flex-none text-subtle" aria-hidden />
        <span className={cx('min-w-0 flex-1 truncate text-sm font-normal', label ? 'text-ink' : 'text-subtle')}>{label ?? placeholder}</span>
      </button>
      <Popover open={t.open} onClose={() => t.setOpen(false)} anchor={t.button} label="Choose a date and time" width={seconds ? 760 : 660}>
        {t.open && (
          <div
            onKeyDown={(e) => {
              // Escape in the months view goes back to the days
              if (e.key === 'Escape' && view === 'months') {
                e.preventDefault()
                e.stopPropagation()
                setView('days')
              }
            }}
          >
            <div className="flex gap-4">
              <div className="w-[276px] flex-none">
                <DayCalendar
                  value={draftDay || day}
                  min={minDay}
                  max={maxDay}
                  view={view}
                  onViewChange={setView}
                  onPick={(d) => {
                    setDraftDay(d)
                    set(fit(d, time || zero))
                  }}
                />
              </div>
              <div className="min-w-0 flex-1 border-l border-line-soft pl-4">
                <p className="mb-2 flex h-7 items-center text-sm font-semibold">{format(parseISO(shownDay), 'EEE d MMM')}</p>
                <div className={partsField}>
                  <TimeParts value={time} onChange={(v) => v && set(fit(shownDay, v))} hourCycle={cycle} seconds={seconds} label="Time" onEnter={t.close} />
                </div>
                <div className="mt-2">
                  <TimeGrids
                    value={time}
                    hourCycle={cycle}
                    seconds={seconds}
                    step={step}
                    {...bounds(shownDay)}
                    onPick={(v, part) => {
                      set(fit(shownDay, v))
                      if (part === (seconds ? 'second' : 'minute')) t.close()
                    }}
                  />
                </div>
              </div>
            </div>
            <CalendarFooter
              left={value ? <FooterButton onClick={() => { onChange(changeEvent('')); t.close() }}>Clear</FooterButton> : null}
              right={inRange(now) && value !== now ? <FooterButton onClick={() => { set(now); t.close() }}>Now</FooterButton> : null}
            />
          </div>
        )}
      </Popover>
    </>
  )
}
