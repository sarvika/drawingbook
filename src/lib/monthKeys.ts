import { useEffect, useRef } from 'react'
import { addDays, addMonths, differenceInCalendarDays, endOfMonth, format, parseISO } from 'date-fns'
import { currentMonth, nextMonth, prevMonth, today } from './format'
import { PRESET_KEYS, type DateRange, type PresetKey } from './dateRange'
import { inField, useShortcutGroup } from './shortcutHelp'

interface Steps {
  /** [ */
  earlier: () => void
  /** ] */
  later: () => void
  /** . */
  now: () => void
}

/**
 * [ and ] step a screen's period back and forward and . goes to the current one, from anywhere on the screen. Nothing
 * happens while a field, a menu or a dialog has the keys, or with a modifier held.
 */
export function useStepKeys(steps: Steps, title: string, what: { earlier: string; later: string; now: string }) {
  const latest = useRef(steps)
  latest.current = steps
  useShortcutGroup({
    title,
    rows: [
      { keys: ['['], what: what.earlier },
      { keys: [']'], what: what.later },
      { keys: ['.'], what: what.now },
    ],
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || typeof e.key !== 'string') return
      const act = e.key === '[' ? 'earlier' : e.key === ']' ? 'later' : e.key === '.' ? 'now' : null
      if (!act || inField(e.target)) return
      latest.current[act]()
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/**
 * [ steps a month back and ] a month forward on any screen that shows a month, and . goes to
 * the current month (and with it the current week, where the screen has one). The later month stops at the current
 * month, and the earlier one at `oldest` when given.
 */
export function useMonthKeys(month: string, onChange: (month: string) => void, oldest?: string) {
  useStepKeys(
    {
      earlier: () => {
        const to = prevMonth(month)
        if (!oldest || to >= oldest) onChange(to)
      },
      later: () => {
        if (month < currentMonth()) onChange(nextMonth(month))
      },
      now: () => onChange(currentMonth()),
    },
    'Month',
    { earlier: 'Earlier month', later: 'Later month', now: 'Current month and week' },
  )
}

const iso = (d: Date): string => format(d, 'yyyy-MM-dd')

/**
 * A date range moved one period back (-1) or forward (1). A range of whole months (a month, a quarter, a year) moves by its
 * own number of months, and one still running (this month, quarter or year so far) by the whole unit; any other range moves by its own number of days. A range
 * that would start after today, or that cannot be moved, gives null.
 */
export function shiftRange([from, to]: DateRange, direction: -1 | 1): DateRange | null {
  const f = parseISO(from)
  const t = parseISO(to)
  if (f > t) return null
  const now = today()
  let next: DateRange
  if (f.getDate() === 1 && (iso(endOfMonth(t)) === to || to === now)) {
    const spanned = (t.getFullYear() - f.getFullYear()) * 12 + t.getMonth() - f.getMonth() + 1
    // A period still running (to date) moves by its whole unit: a month, a quarter or a year
    const months = iso(endOfMonth(t)) === to ? spanned : spanned <= 1 ? 1 : spanned <= 3 ? 3 : 12
    const start = addMonths(f, direction * months)
    const end = iso(endOfMonth(addMonths(start, months - 1)))
    next = [iso(start), end > now ? now : end]
  } else {
    const span = differenceInCalendarDays(t, f) + 1
    next = [iso(addDays(f, direction * span)), iso(addDays(t, direction * span))]
  }
  return next[0] > now ? null : next
}

interface RangeState {
  from: string
  to: string
  choosePreset: (preset: PresetKey) => void
  setRange: (from: string, to: string) => void
  presetDates: (preset: PresetKey) => DateRange
}

/**
 * [ and ] move the date range of a screen one period back or forward, and . goes to this month. A result that equals a
 * preset (this month, last month, ...) selects that preset.
 */
export function useRangeKeys(range: RangeState) {
  const apply = (next: DateRange | null) => {
    if (!next) return
    const preset = PRESET_KEYS.find((k) => range.presetDates(k).join() === next.join())
    if (preset) range.choosePreset(preset)
    else range.setRange(next[0], next[1])
  }
  useStepKeys(
    {
      earlier: () => apply(shiftRange([range.from, range.to], -1)),
      later: () => apply(shiftRange([range.from, range.to], 1)),
      now: () => range.choosePreset('thisMonth'),
    },
    'Dates',
    { earlier: 'Earlier period (a month, quarter, or the same number of days)', later: 'Later period', now: 'This month' },
  )
}

