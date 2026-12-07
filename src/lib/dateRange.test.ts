import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PRESETS, PRESET_KEYS, PRESET_OPTIONS, PRESET_VALUES, isDate } from './dateRange'

/** Sets today to a local date and time, so the results do not depend on the machine's time zone. */
const setToday = (year: number, month: number, day: number) => vi.setSystemTime(new Date(year, month - 1, day, 10, 0))

beforeEach(() => {
  vi.useFakeTimers()
  setToday(2026, 5, 20)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('PRESETS', () => {
  it('this month runs from its first day to today', () => {
    expect(PRESETS.thisMonth(1)).toEqual(['2026-05-01', '2026-05-20'])
  })

  it('this month is a single day on the first of the month', () => {
    setToday(2026, 6, 1)
    expect(PRESETS.thisMonth(1)).toEqual(['2026-06-01', '2026-06-01'])
  })

  it('last month is the whole previous month', () => {
    expect(PRESETS.lastMonth(1)).toEqual(['2026-04-01', '2026-04-30'])
  })

  it('last month in January is December of the year before', () => {
    setToday(2026, 1, 15)
    expect(PRESETS.lastMonth(1)).toEqual(['2025-12-01', '2025-12-31'])
  })

  it('last month ends on 29 February in a leap year', () => {
    setToday(2024, 3, 10)
    expect(PRESETS.lastMonth(1)).toEqual(['2024-02-01', '2024-02-29'])
  })

  it('last month is the whole of February on 31 March', () => {
    setToday(2026, 3, 31)
    expect(PRESETS.lastMonth(1)).toEqual(['2026-02-01', '2026-02-28'])
  })

  describe('for a company year that starts in January', () => {
    it('this quarter runs from its first day to today', () => {
      expect(PRESETS.thisQuarter(1)).toEqual(['2026-04-01', '2026-05-20'])
    })

    it('last quarter is the whole previous quarter', () => {
      expect(PRESETS.lastQuarter(1)).toEqual(['2026-01-01', '2026-03-31'])
    })

    it('last quarter in the first quarter is the last quarter of the year before', () => {
      setToday(2026, 2, 10)
      expect(PRESETS.lastQuarter(1)).toEqual(['2025-10-01', '2025-12-31'])
    })

    it('this year runs from 1 January to today', () => {
      expect(PRESETS.thisYear(1)).toEqual(['2026-01-01', '2026-05-20'])
    })
  })

  describe('for a company year that starts in another month', () => {
    it('quarters follow the first month of the year', () => {
      expect(PRESETS.thisQuarter(2)).toEqual(['2026-05-01', '2026-05-20'])
      expect(PRESETS.lastQuarter(2)).toEqual(['2026-02-01', '2026-04-30'])
    })

    it('this year starts in the year before when its first month is still ahead', () => {
      setToday(2026, 1, 15)
      expect(PRESETS.thisYear(4)).toEqual(['2025-04-01', '2026-01-15'])
    })

    it('this year starts in the current year once its first month has come', () => {
      expect(PRESETS.thisYear(4)).toEqual(['2026-04-01', '2026-05-20'])
    })
  })
})

describe('preset lists', () => {
  it('list every preset once, with Custom last', () => {
    expect(PRESET_KEYS).toEqual(['thisMonth', 'lastMonth', 'thisQuarter', 'lastQuarter', 'thisYear'])
    expect(PRESET_VALUES).toEqual([...PRESET_KEYS, 'custom'])
  })

  it('have a label for every value, in the same order', () => {
    expect(PRESET_OPTIONS.map((o) => o.value)).toEqual(PRESET_VALUES)
    expect(PRESET_OPTIONS.every((o) => o.label.length > 0)).toBe(true)
  })
})

describe('isDate', () => {
  it('accepts a real calendar date written yyyy-MM-dd', () => {
    expect(isDate('2026-05-20')).toBe(true)
    expect(isDate('2024-02-29')).toBe(true)
    expect(isDate('2026-12-31')).toBe(true)
  })

  it('rejects a day that does not exist', () => {
    expect(isDate('2026-02-29')).toBe(false)
    expect(isDate('2026-04-31')).toBe(false)
    expect(isDate('2026-99-99')).toBe(false)
    expect(isDate('2026-13-01')).toBe(false)
    expect(isDate('2026-00-10')).toBe(false)
  })

  it('rejects another format', () => {
    expect(isDate('2026-5-2')).toBe(false)
    expect(isDate('20260520')).toBe(false)
    expect(isDate('20-05-2026')).toBe(false)
    expect(isDate('2026-05-20T10:00')).toBe(false)
    expect(isDate(' 2026-05-20')).toBe(false)
    expect(isDate('2026-05')).toBe(false)
  })

  it('rejects an empty value', () => {
    expect(isDate('')).toBe(false)
    expect(isDate(null)).toBe(false)
    expect(isDate(undefined)).toBe(false)
  })
})
