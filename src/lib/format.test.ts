import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  currentMonth,
  dateRange,
  dayLabel,
  initials,
  isoDate,
  lastMonths,
  monthKey,
  monthLabel,
  nextMonth,
  prevMonth,
  shortDate,
  stamp,
  stampLong,
  today,
} from './format'

// Today is Friday 27 November 2026, 3 PM local time
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 27, 15, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

/** An ISO instant for a local date and time, as the server sends it. */
const at = (y: number, m: number, d: number, h: number, min: number, s = 0) => new Date(y, m - 1, d, h, min, s).toISOString()



describe('months', () => {
  it('writes a month key as yyyy-MM', () => {
    expect(monthKey(new Date(2026, 0, 31))).toBe('2026-01')
    expect(currentMonth()).toBe('2026-11')
  })

  it('labels a month', () => {
    expect(monthLabel('2026-01')).toBe('January 2026')
  })

  it('steps to the previous and next month across a year', () => {
    expect(prevMonth('2026-01')).toBe('2025-12')
    expect(prevMonth('2026-11')).toBe('2026-10')
    expect(nextMonth('2025-12')).toBe('2026-01')
    expect(nextMonth('2026-02')).toBe('2026-03')
  })

  it('lists the last months, newest first', () => {
    expect(lastMonths(3)).toEqual(['2026-11', '2026-10', '2026-09'])
    expect(lastMonths(0)).toEqual([])
  })

  it('lists the last months across a year, from the last day of a month', () => {
    vi.setSystemTime(new Date(2026, 2, 31, 12, 0))
    expect(lastMonths(4)).toEqual(['2026-03', '2026-02', '2026-01', '2025-12'])
  })
})

describe('dates', () => {
  it('labels a day with its weekday', () => {
    expect(dayLabel('2026-11-02')).toBe('Mon 2 Nov')
  })

  it('writes a short date, or a dash without one', () => {
    expect(shortDate('2026-01-05')).toBe('5 Jan 2026')
    expect(shortDate(null)).toBe('—')
    expect(shortDate(undefined)).toBe('—')
    expect(shortDate('')).toBe('—')
  })

  it('writes a date range, open without an end', () => {
    expect(dateRange('2026-01-01', '2026-03-31')).toBe('1 Jan 2026 – 31 Mar 2026')
    expect(dateRange('2026-01-01', null)).toBe('1 Jan 2026 – open')
    expect(dateRange('2026-01-01', undefined)).toBe('1 Jan 2026 – open')
  })

  it('gives today and any date as yyyy-MM-dd', () => {
    expect(today()).toBe('2026-11-27')
    expect(isoDate(new Date(2025, 11, 31, 23, 59))).toBe('2025-12-31')
  })
})

describe('stamp', () => {
  it('says "Today" for a moment today', () => {
    expect(stamp(at(2026, 11, 27, 9, 5))).toBe('Today, 9:05 AM')
  })

  it('says "Yesterday" for a moment yesterday', () => {
    expect(stamp(at(2026, 11, 26, 18, 40))).toBe('Yesterday, 6:40 PM')
  })

  it('gives the weekday and date for an earlier day this year', () => {
    expect(stamp(at(2026, 11, 24, 11, 5))).toBe('Tue 24 Nov, 11:05 AM')
  })

  it('gives the year for a day in another year', () => {
    expect(stamp(at(2025, 11, 24, 9, 30))).toBe('24 Nov 2025, 9:30 AM')
  })

  it('shows a dash without a moment', () => {
    expect(stamp(null)).toBe('—')
    expect(stamp(undefined)).toBe('—')
    expect(stamp('')).toBe('—')
  })
})

describe('stampLong', () => {
  it('writes the full date and time with seconds', () => {
    expect(stampLong(at(2026, 11, 23, 16, 12, 7))).toBe('Monday, 23 November 2026 at 4:12:07 PM')
  })
})

describe('initials', () => {
  it('takes the first letter of the first two names, in capitals', () => {
    expect(initials('Ada Lovelace')).toBe('AL')
    expect(initials('ada king lovelace')).toBe('AK')
    expect(initials('Plato')).toBe('P')
  })

  it('ignores extra spaces', () => {
    expect(initials('  Ada   Lovelace ')).toBe('AL')
  })

  it('is empty without a name', () => {
    expect(initials('')).toBe('')
    expect(initials()).toBe('')
  })
})


