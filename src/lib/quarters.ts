// Quarters of a year that starts in a given month (1 = January), for fiscal years.
// The same rules and names as the server (Quarters.java): 2026-Q1 and 2026 for a year that starts in January,
// FY2026-27 Q1 and FY2026-27 otherwise.
import { addMonths, format, parseISO, subDays } from 'date-fns'

const iso = (d: Date): string => format(d, 'yyyy-MM-dd')

/** The first day of the quarter that holds the date. */
export function quarterStart(date: Date, startMonth: number): Date {
  const offset = (((date.getMonth() + 1 - startMonth) % 12) + 12) % 12
  return new Date(date.getFullYear(), date.getMonth() - (offset % 3), 1)
}

/** The last day of the quarter that starts on `start`. */
export const quarterEnd = (start: Date): Date => subDays(addMonths(start, 3), 1)

/** The first day of the year that holds the date. */
export function yearStart(date: Date, startMonth: number): Date {
  const offset = (((date.getMonth() + 1 - startMonth) % 12) + 12) % 12
  return new Date(date.getFullYear(), date.getMonth() - offset, 1)
}

/** The name of the quarter that starts on `start` (yyyy-MM-dd): 2026-Q1, or FY2026-27 Q1. */
export function quarterLabel(start: string, startMonth: number): string {
  const s = parseISO(start)
  const y = yearStart(s, startMonth)
  const quarter = Math.floor(((s.getFullYear() - y.getFullYear()) * 12 + s.getMonth() - y.getMonth()) / 3) + 1
  if (startMonth === 1) return `${y.getFullYear()}-Q${quarter}`
  return `FY${y.getFullYear()}-${String((y.getFullYear() + 1) % 100).padStart(2, '0')} Q${quarter}`
}

/** Start dates (yyyy-MM-dd) of the quarters from `before` quarters ago to `after` quarters ahead of today's. */
export function quarterStarts(startMonth: number, before: number, after: number): string[] {
  const current = quarterStart(new Date(), startMonth)
  return Array.from({ length: before + after + 1 }, (_, i) => iso(addMonths(current, (i - before) * 3)))
}

/** This quarter so far, and the whole last quarter, as [from, to]. */
export const thisQuarter = (startMonth: number): [string, string] => [iso(quarterStart(new Date(), startMonth)), iso(new Date())]
export function lastQuarter(startMonth: number): [string, string] {
  const start = addMonths(quarterStart(new Date(), startMonth), -3)
  return [iso(start), iso(quarterEnd(start))]
}

/** This year so far. */
export const thisYear = (startMonth: number): [string, string] => [iso(yearStart(new Date(), startMonth)), iso(new Date())]
