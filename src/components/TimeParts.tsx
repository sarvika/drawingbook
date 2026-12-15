import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { fromSeconds, nowTime, toSeconds, type HourCycle } from '../lib/time'
import { cx } from './ui'

/* ---------- Hour cycle ---------- */

const HourCycleContext = createContext<HourCycle>(24)

/** Sets the hour cycle of every time control inside it that does not set its own `hourCycle`. Without it, 24. */
export function HourCycleProvider({ hourCycle, children }: { hourCycle: HourCycle; children: ReactNode }) {
  return <HourCycleContext.Provider value={hourCycle}>{children}</HourCycleContext.Provider>
}

/** The hour cycle a control uses: its own, or else the provider's, or else 24. */
export function useHourCycle(own?: HourCycle): HourCycle {
  const app = useContext(HourCycleContext)
  return own ?? app
}

/* ---------- Time parts ---------- */

type Part = 'hour' | 'minute' | 'second' | 'period'

interface TimePartsProps {
  /** HH:mm (HH:mm:ss with `seconds`), or '' while a part is empty. */
  value: string
  /** Called with the time once every part is set, or with '' when a part is emptied. */
  onChange: (value: string) => void
  hourCycle: HourCycle
  /** Adds a seconds part; the value is then HH:mm:ss. */
  seconds?: boolean
  /** Minutes ↑ and ↓ move the minutes by (default 1). */
  step?: number
  invalid?: boolean
  disabled?: boolean
  /** The name of the group for screen readers. */
  label?: string
  autoFocus?: boolean
  /** Enter on a part: empty minutes and seconds are filled with 00 first. */
  onEnter?: () => void
  className?: string
}

const partClass =
  'rounded-chip px-0.5 tabular outline-none focus:bg-accent focus:text-on-accent aria-[valuetext=Empty]:text-subtle aria-[valuetext=Empty]:focus:text-on-accent'

/**
 * A time typed in place as hour, minute (and second) parts, with AM/PM in 12-hour time. Digits fill a part and move on to
 * the next one; ↑ and ↓ change the focused part and wrap round, ← and → move between parts, Backspace empties a part,
 * `a` and `p` set AM or PM.
 */
export function TimeParts({ value, onChange, hourCycle, seconds = false, step = 1, invalid, disabled, label, autoFocus, onEnter, className }: TimePartsProps) {
  const read = (v: string) => (v ? toSeconds(v) : null)
  const [hour, setHour] = useState<number | null>(value ? Math.floor(read(value)! / 3600) : null)
  const [minute, setMinute] = useState<number | null>(value ? Math.floor((read(value)! % 3600) / 60) : null)
  const [second, setSecond] = useState<number | null>(value ? read(value)! % 60 : null)
  // AM or PM while the hour is empty in 12-hour time
  const [half, setHalf] = useState<'am' | 'pm'>(value && read(value)! >= 12 * 3600 ? 'pm' : 'am')
  const typed = useRef('')
  const refs = useRef<Partial<Record<Part, HTMLSpanElement | null>>>({})
  const twelve = hourCycle === 12
  const order: Part[] = ['hour', 'minute', ...(seconds ? (['second'] as const) : []), ...(twelve ? (['period'] as const) : [])]

  const compose = (h: number | null, m: number | null, s: number | null) =>
    h !== null && m !== null && (!seconds || s !== null) ? fromSeconds(h * 3600 + m * 60 + (s ?? 0), seconds) : ''
  const composed = compose(hour, minute, second)

  // A new value from outside replaces the parts; an empty one leaves a half-typed time alone
  useEffect(() => {
    if (value && value !== composed) {
      const t = toSeconds(value)
      setHour(Math.floor(t / 3600))
      setMinute(Math.floor((t % 3600) / 60))
      setSecond(t % 60)
      setHalf(t >= 12 * 3600 ? 'pm' : 'am')
    } else if (!value && composed) {
      setHour(null)
      setMinute(null)
      setSecond(null)
    }
    // Only a change of value from outside matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  useEffect(() => {
    if (autoFocus) refs.current.hour?.focus()
  }, [autoFocus])

  const commit = (h: number | null, m: number | null, s: number | null) => {
    setHour(h)
    setMinute(m)
    setSecond(s)
    if (h !== null) setHalf(h >= 12 ? 'pm' : 'am')
    const next = compose(h, m, s)
    if (next !== value) onChange(next)
  }
  const focus = (p: Part | undefined) => {
    typed.current = ''
    if (p) refs.current[p]?.focus()
  }
  const move = (p: Part, n: number) => focus(order[order.indexOf(p) + n])
  const pm = hour !== null ? hour >= 12 && hour < 24 : half === 'pm'
  /** A 12-hour clock hour as a 24-hour one, in the current half of the day. */
  const from12 = (h12: number) => (h12 % 12) + (pm ? 12 : 0)
  const set = (p: 'minute' | 'second', n: number | null) => (p === 'minute' ? commit(hour, n, second) : commit(hour, minute, n))

  function onKey(e: KeyboardEvent<HTMLSpanElement>, p: Part) {
    if (disabled) return
    const k = e.key
    if (k === 'Enter') {
      e.preventDefault()
      if (hour !== null) commit(hour, minute ?? 0, second ?? 0)
      onEnter?.()
      return
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault()
      move(p, k === 'ArrowLeft' ? -1 : 1)
      return
    }
    if (k === 'Backspace' || k === 'Delete') {
      e.preventDefault()
      typed.current = ''
      if (p === 'hour') commit(null, minute, second)
      else if (p !== 'period') set(p, null)
      return
    }
    if (k === ':' || k === '.') {
      e.preventDefault()
      move(p, 1)
      return
    }
    if (p === 'period') {
      const want = k === 'a' || k === 'A' ? 'am' : k === 'p' || k === 'P' ? 'pm' : k === 'ArrowUp' || k === 'ArrowDown' ? (pm ? 'am' : 'pm') : null
      if (!want) return
      e.preventDefault()
      if (hour === null) setHalf(want)
      else commit((hour % 12) + (want === 'pm' ? 12 : 0), minute, second)
      return
    }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault()
      typed.current = ''
      const dir = k === 'ArrowUp' ? 1 : -1
      const now = toSeconds(nowTime(true))
      if (p === 'hour') {
        commit(hour === null ? Math.floor(now / 3600) : (hour + dir + 24) % 24, minute, second)
        return
      }
      const current = p === 'minute' ? minute : second
      const every = p === 'minute' ? Math.max(1, Math.min(30, Math.round(step))) : 1
      // The next or previous multiple of the step, so an off-step minute lands on the step
      const next =
        current === null ? (p === 'minute' ? Math.floor(((now % 3600) / 60) / every) * every : 0)
        : dir > 0 ? (Math.floor(current / every) + 1) * every
        : (Math.ceil(current / every) - 1) * every
      set(p, ((next % 60) + 60) % 60)
      return
    }
    if (!/^\d$/.test(k)) return
    e.preventDefault()
    const d = Number(k)
    const buffer = typed.current + k
    const n = Number(buffer)
    if (p === 'hour') {
      const top = twelve ? 12 : 23
      if (buffer.length === 2 && n <= top && (!twelve || n >= 1)) {
        commit(twelve ? from12(n) : n, minute, second)
        move(p, 1)
      } else if (d > (twelve ? 1 : 2)) {
        commit(twelve ? from12(d) : d, minute, second)
        move(p, 1)
      } else {
        typed.current = k
        if (!twelve || d >= 1) commit(twelve ? from12(d) : d, minute, second)
      }
    } else if (buffer.length === 2 && n <= 59) {
      set(p, n)
      move(p, 1)
    } else if (d > 5) {
      set(p, d)
      move(p, 1)
    } else {
      typed.current = k
      set(p, d)
    }
  }

  const two = (n: number | null) => (n === null ? '--' : String(n).padStart(2, '0'))
  const part = (p: Part, name: string, text: string, now: number | null, lo: number, hi: number) => (
    <span
      ref={(el) => { refs.current[p] = el }}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-label={name}
      aria-valuenow={now ?? undefined}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuetext={now === null ? 'Empty' : text}
      aria-disabled={disabled || undefined}
      onKeyDown={(e) => onKey(e, p)}
      onFocus={() => { typed.current = '' }}
      className={partClass}
    >
      {text}
    </span>
  )
  const colon = <span className="text-subtle" aria-hidden>:</span>

  return (
    <span
      role="group"
      aria-label={label}
      aria-invalid={invalid || undefined}
      onMouseDown={(e) => {
        // A click beside the parts focuses the first one
        if (!disabled && !(e.target as HTMLElement).closest('[role="spinbutton"]')) {
          e.preventDefault()
          focus('hour')
        }
      }}
      className={cx('inline-flex items-center', className)}
    >
      {part('hour', 'Hours', hour === null ? '--' : twelve ? two(hour % 12 || 12) : two(hour), twelve && hour !== null ? hour % 12 || 12 : hour, twelve ? 1 : 0, twelve ? 12 : 23)}
      {colon}
      {part('minute', 'Minutes', two(minute), minute, 0, 59)}
      {seconds && (
        <>
          {colon}
          {part('second', 'Seconds', two(second), second, 0, 59)}
        </>
      )}
      {twelve && (
        <>
          <span className="w-1.5" aria-hidden />
          <span
            ref={(el) => { refs.current.period = el }}
            role="spinbutton"
            tabIndex={disabled ? -1 : 0}
            aria-label="AM or PM"
            aria-valuetext={pm ? 'PM' : 'AM'}
            aria-disabled={disabled || undefined}
            onKeyDown={(e) => onKey(e, 'period')}
            className={partClass}
          >
            {pm ? 'PM' : 'AM'}
          </span>
        </>
      )}
    </span>
  )
}

/* ---------- Hour, minute and second grids ---------- */

interface TimeGridsProps {
  /** HH:mm or HH:mm:ss, or '' for none. */
  value: string
  /** Called with the new time and the grid it was picked in. */
  onPick: (value: string, part: 'hour' | 'minute' | 'second') => void
  hourCycle: HourCycle
  seconds?: boolean
  /** Minutes between the minute marks; at least 5 (default 5). Other minutes are typed in the parts. */
  step?: number
  min?: string
  max?: string
  /** `row` (default) puts the grids side by side; `stack` puts them one under another, for a narrow panel. */
  layout?: 'stack' | 'row'
}

/** Whether any second of `[from, from + length)` is within `min`–`max`. */
const overlaps = (from: number, length: number, min?: string, max?: string) =>
  (!max || from <= toSeconds(max)) && (!min || from + length - 1 >= toSeconds(min))

/**
 * Every hour, the minute marks and (with `seconds`) the second marks as grids of buttons, all in view at once. A pick
 * keeps the other parts of the time, moved into `min`–`max` when needed. Times outside `min`–`max` cannot be picked.
 * In each grid the arrow keys move and Enter or Space picks.
 */
export function TimeGrids({ value, onPick, hourCycle, seconds = false, step = 5, min, max, layout = 'row' }: TimeGridsProps) {
  const row = layout === 'row'
  const every = Math.max(5, Math.min(30, Math.round(step)))
  const base = value ? toSeconds(value) : Math.floor(toSeconds(nowTime()) / (every * 60)) * every * 60
  const h = Math.floor(base / 3600)
  const m = Math.floor((base % 3600) / 60)
  const s = base % 60
  const has = !!value
  const twelve = hourCycle === 12
  const pm = h >= 12

  const clamp = (t: number) => {
    const lo = min ? toSeconds(min) : 0
    const hi = max ? toSeconds(max) : 86399
    return Math.min(hi, Math.max(lo, t))
  }
  const pick = (t: number, part: 'hour' | 'minute' | 'second') => onPick(fromSeconds(clamp(t), seconds), part)

  const hours = twelve ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((x) => (x % 12) + (pm ? 12 : 0)) : Array.from({ length: 24 }, (_, i) => i)
  const minuteMarks = Array.from({ length: Math.ceil(60 / every) }, (_, i) => i * every)
  const secondMarks = Array.from({ length: 12 }, (_, i) => i * 5)

  const label = (text: string, extra?: ReactNode) => (
    <div className="mb-1 flex h-6 items-center justify-between">
      <span className="text-xs font-medium uppercase tracking-wide text-faint">{text}</span>
      {extra}
    </div>
  )

  return (
    <div className={row ? 'flex gap-4' : 'flex flex-col gap-2'}>
      <div className={cx(row && 'flex-[3]')}>
        {label(
          'Hour',
          twelve && (
            <span className="flex gap-0.5" role="group" aria-label="AM or PM">
              {(['AM', 'PM'] as const).map((p) => {
                const on = (p === 'PM') === pm
                const target = (h % 12) + (p === 'PM' ? 12 : 0)
                const can = overlaps(p === 'PM' ? 12 * 3600 : 0, 12 * 3600, min, max)
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={has && on}
                    disabled={!can}
                    onClick={() => pick(target * 3600 + m * 60 + s, 'hour')}
                    className={cx(
                      'h-6 rounded-chip px-2 text-xs font-medium transition-colors',
                      has && on ? 'bg-accent text-on-accent' : can ? 'cursor-pointer text-ink-2 hover:bg-line-soft' : 'cursor-default text-line-strong',
                    )}
                  >
                    {p}
                  </button>
                )
              })}
            </span>
          ),
        )}
        <CellGrid
          label="Hour"
          compact={row}
          columns={6}
          cells={hours.map((hh) => ({
            key: hh,
            text: twelve ? String(hh % 12 || 12) : String(hh).padStart(2, '0'),
            selected: has && hh === h,
            enabled: overlaps(hh * 3600, 3600, min, max),
            onPick: () => pick(hh * 3600 + m * 60 + s, 'hour'),
          }))}
        />
      </div>
      <div className={cx(row && 'flex-[2]')}>
        {label('Minute')}
        <CellGrid
          label="Minute"
          compact={row}
          columns={row ? 3 : 6}
          cells={minuteMarks.map((mm) => ({
            key: mm,
            text: `:${String(mm).padStart(2, '0')}`,
            selected: has && mm === m,
            enabled: overlaps(h * 3600 + mm * 60, 60, min, max),
            onPick: () => pick(h * 3600 + mm * 60 + s, 'minute'),
          }))}
        />
      </div>
      {seconds && (
        <div className={cx(row && 'flex-[2]')}>
          {label('Second')}
          <CellGrid
            label="Second"
            compact={row}
            columns={row ? 3 : 6}
            cells={secondMarks.map((ss) => ({
              key: ss,
              text: `:${String(ss).padStart(2, '0')}`,
              selected: has && ss === s,
              enabled: overlaps(h * 3600 + m * 60 + ss, 1, min, max),
              onPick: () => pick(h * 3600 + m * 60 + ss, 'second'),
            }))}
          />
        </div>
      )}
    </div>
  )
}

interface Cell {
  key: number
  text: string
  selected: boolean
  enabled: boolean
  onPick: () => void
}

/** A grid of buttons with one tab stop: the picked one, or the first that can be picked. The arrow keys move. */
function CellGrid({ label, columns, cells, compact }: { label: string; columns: number; cells: Cell[]; compact?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const stop = cells.find((c) => c.selected && c.enabled) ?? cells.find((c) => c.enabled)
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const n = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns } as Record<string, number>)[e.key]
    if (!n) return
    e.preventDefault()
    const buttons = [...(box.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    let i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    for (i += n; i >= 0 && i < buttons.length; i += n) {
      if (!buttons[i]!.disabled) {
        buttons[i]!.focus()
        return
      }
    }
  }
  return (
    <div ref={box} role="group" aria-label={label} onKeyDown={onKey} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {cells.map((c) => (
        <button
          key={c.key}
          type="button"
          tabIndex={c === stop ? 0 : -1}
          aria-pressed={c.selected}
          disabled={!c.enabled}
          onClick={c.onPick}
          className={cx(
            compact ? 'h-7 rounded-control text-xs tabular outline-none' : 'h-8 rounded-control text-sm tabular outline-none',
            'transition-colors focus-visible:ring-2 focus-visible:ring-accent/60',
            !c.enabled && 'cursor-default text-line-strong',
            c.enabled && !c.selected && 'cursor-pointer text-ink hover:bg-line-soft',
            c.selected && 'bg-accent font-semibold text-on-accent',
          )}
        >
          {c.text}
        </button>
      ))}
    </div>
  )
}

/** The look of a time typed in place: the field look of the library's inputs. */
export const partsField =
  'flex h-8 items-center gap-2 rounded-control border border-transparent bg-ink/[0.045] px-3 text-sm font-normal text-ink transition-[background-color,box-shadow,border-color] duration-150 hover:bg-ink/[0.07] focus-within:border-accent focus-within:bg-field-bg focus-within:ring-3 focus-within:ring-accent/15 has-[[aria-invalid=true]]:border-bad'
