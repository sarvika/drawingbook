import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shiftRange } from './monthKeys'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 18, 10))
})
afterEach(() => vi.useRealTimers())

describe('shiftRange', () => {
  it('moves this month so far to last month and back', () => {
    expect(shiftRange(['2026-11-01', '2026-11-18'], -1)).toEqual(['2026-10-01', '2026-10-31'])
    expect(shiftRange(['2026-10-01', '2026-10-31'], 1)).toEqual(['2026-11-01', '2026-11-18'])
  })

  it('moves a quarter by three months and a year by twelve', () => {
    expect(shiftRange(['2026-07-01', '2026-09-30'], -1)).toEqual(['2026-04-01', '2026-06-30'])
    expect(shiftRange(['2026-01-01', '2026-11-18'], -1)).toEqual(['2025-01-01', '2025-12-31'])
    expect(shiftRange(['2026-10-01', '2026-11-18'], -1)).toEqual(['2026-07-01', '2026-09-30'])
  })

  it('moves any other range by its own number of days', () => {
    expect(shiftRange(['2026-11-03', '2026-11-09'], -1)).toEqual(['2026-10-27', '2026-11-02'])
  })

  it('does not move past today', () => {
    expect(shiftRange(['2026-11-01', '2026-11-18'], 1)).toBeNull()
    expect(shiftRange(['2026-11-10', '2026-11-18'], 1)).toBeNull()
  })
})
