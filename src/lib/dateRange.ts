import { endOfMonth, format, isValid, parseISO, startOfMonth, subMonths } from 'date-fns'
import { today } from './format'
import { lastQuarter, thisQuarter, thisYear } from './quarters'

const d = (x: Date) => format(x, 'yyyy-MM-dd')

export type DateRange = [string, string]
export type PresetKey = 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'lastQuarter' | 'thisYear'
export type Preset = PresetKey | 'custom'

/** Date presets; quarters and the year follow the first month of the year (`startMonth`, 1 = January). */
export const PRESETS: Record<PresetKey, (startMonth: number) => DateRange> = {
  thisMonth: () => [d(startOfMonth(new Date())), today()],
  lastMonth: () => [d(startOfMonth(subMonths(new Date(), 1))), d(endOfMonth(subMonths(new Date(), 1)))],
  thisQuarter,
  lastQuarter,
  thisYear,
}

export const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[]
export const PRESET_VALUES: readonly Preset[] = [...PRESET_KEYS, 'custom']

export const PRESET_OPTIONS: { value: Preset; label: string }[] = [
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'thisQuarter', label: 'This quarter' },
  { value: 'lastQuarter', label: 'Last quarter' },
  { value: 'thisYear', label: 'This year' },
  { value: 'custom', label: 'Custom' },
]

/** A real calendar date written yyyy-MM-dd (2026-99-99 is not one). */
export const isDate = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && isValid(parseISO(s))
