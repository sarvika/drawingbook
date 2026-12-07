import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lastQuarter, quarterEnd, quarterLabel, quarterStart, quarterStarts, thisQuarter, thisYear, yearStart } from './quarters'

const day = (y: number, m: number, d: number): Date => new Date(y, m - 1, d)

/** Fixes today's date for the functions that read the clock. */
const today = (y: number, m: number, d: number): void => {
  vi.setSystemTime(new Date(y, m - 1, d, 10, 0))
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('quarterStart', () => {
  it('finds the calendar quarter for a year that starts in January', () => {
    expect(quarterStart(day(2026, 1, 1), 1)).toEqual(day(2026, 1, 1))
    expect(quarterStart(day(2026, 5, 20), 1)).toEqual(day(2026, 4, 1))
    expect(quarterStart(day(2026, 12, 31), 1)).toEqual(day(2026, 10, 1))
  })

  it('finds the quarter of a year that starts in April', () => {
    expect(quarterStart(day(2026, 4, 1), 4)).toEqual(day(2026, 4, 1))
    expect(quarterStart(day(2026, 6, 30), 4)).toEqual(day(2026, 4, 1))
    expect(quarterStart(day(2026, 2, 10), 4)).toEqual(day(2026, 1, 1))
  })

  it('finds a quarter that starts in the year before', () => {
    // A year that starts in December: its first quarter is December to February
    expect(quarterStart(day(2026, 1, 15), 12)).toEqual(day(2025, 12, 1))
    expect(quarterStart(day(2026, 2, 28), 12)).toEqual(day(2025, 12, 1))
    expect(quarterStart(day(2026, 3, 1), 12)).toEqual(day(2026, 3, 1))
  })
})

describe('quarterEnd', () => {
  it('is the last day of the third month', () => {
    expect(quarterEnd(day(2026, 1, 1))).toEqual(day(2026, 3, 31))
    expect(quarterEnd(day(2026, 4, 1))).toEqual(day(2026, 6, 30))
    expect(quarterEnd(day(2026, 10, 1))).toEqual(day(2026, 12, 31))
  })

  it('ends in the next year for a quarter that starts in December', () => {
    expect(quarterEnd(day(2025, 12, 1))).toEqual(day(2026, 2, 28))
    expect(quarterEnd(day(2027, 12, 1))).toEqual(day(2028, 2, 29))
  })
})

describe('yearStart', () => {
  it('is January 1 for a year that starts in January', () => {
    expect(yearStart(day(2026, 8, 15), 1)).toEqual(day(2026, 1, 1))
  })

  it('is April 1 of the same year from April on', () => {
    expect(yearStart(day(2026, 4, 1), 4)).toEqual(day(2026, 4, 1))
    expect(yearStart(day(2026, 12, 31), 4)).toEqual(day(2026, 4, 1))
  })

  it('is April 1 of the year before until March', () => {
    expect(yearStart(day(2026, 3, 31), 4)).toEqual(day(2025, 4, 1))
    expect(yearStart(day(2026, 1, 1), 4)).toEqual(day(2025, 4, 1))
  })
})

describe('quarterLabel', () => {
  it('names a quarter of a year that starts in January', () => {
    expect(quarterLabel('2026-01-01', 1)).toBe('2026-Q1')
    expect(quarterLabel('2026-07-01', 1)).toBe('2026-Q3')
    expect(quarterLabel('2026-10-01', 1)).toBe('2026-Q4')
  })

  it('names a quarter of a financial year', () => {
    expect(quarterLabel('2026-04-01', 4)).toBe('FY2026-27 Q1')
    expect(quarterLabel('2026-10-01', 4)).toBe('FY2026-27 Q3')
    // January to March belongs to the year that started the April before
    expect(quarterLabel('2026-01-01', 4)).toBe('FY2025-26 Q4')
  })

  it('names a quarter that starts in December after the year it starts in', () => {
    expect(quarterLabel('2025-12-01', 12)).toBe('FY2025-26 Q1')
    expect(quarterLabel('2026-09-01', 12)).toBe('FY2025-26 Q4')
  })

  it('writes the second year with two digits across a century', () => {
    expect(quarterLabel('2099-04-01', 4)).toBe('FY2099-00 Q1')
    expect(quarterLabel('2008-07-01', 4)).toBe('FY2008-09 Q2')
  })
})

describe('quarterStarts', () => {
  it('lists the quarters around today in order', () => {
    today(2026, 5, 20)
    expect(quarterStarts(1, 1, 1)).toEqual(['2026-01-01', '2026-04-01', '2026-07-01'])
  })

  it('crosses into the year before and after', () => {
    today(2026, 1, 15)
    expect(quarterStarts(1, 2, 4)).toEqual(['2025-07-01', '2025-10-01', '2026-01-01', '2026-04-01', '2026-07-01', '2026-10-01', '2027-01-01'])
  })

  it('lists only the current quarter without quarters before or after', () => {
    today(2026, 2, 10)
    expect(quarterStarts(4, 0, 0)).toEqual(['2026-01-01'])
  })
})

describe('thisQuarter', () => {
  it('runs from the start of the quarter to today', () => {
    today(2026, 5, 20)
    expect(thisQuarter(1)).toEqual(['2026-04-01', '2026-05-20'])
  })

  it('is a single day on the first day of a quarter', () => {
    today(2026, 7, 1)
    expect(thisQuarter(1)).toEqual(['2026-07-01', '2026-07-01'])
  })
})

describe('lastQuarter', () => {
  it('is the whole quarter before the current one', () => {
    today(2026, 5, 20)
    expect(lastQuarter(1)).toEqual(['2026-01-01', '2026-03-31'])
  })

  it('reaches into the year before', () => {
    today(2026, 2, 10)
    expect(lastQuarter(1)).toEqual(['2025-10-01', '2025-12-31'])
    expect(lastQuarter(4)).toEqual(['2025-10-01', '2025-12-31'])
  })
})

describe('thisYear', () => {
  it('runs from January 1 to today for a calendar year', () => {
    today(2026, 5, 20)
    expect(thisYear(1)).toEqual(['2026-01-01', '2026-05-20'])
  })

  it('starts in the year before for a financial year before its start month', () => {
    today(2026, 2, 10)
    expect(thisYear(4)).toEqual(['2025-04-01', '2026-02-10'])
  })
})
