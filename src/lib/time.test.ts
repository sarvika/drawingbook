import { describe, expect, it } from 'vitest'
import { formatDuration, formatTime, fromSeconds, parseTime, timeInRange, timePattern, toSeconds } from './time'

describe('toSeconds and fromSeconds', () => {
  it('convert between times and seconds since midnight', () => {
    expect(toSeconds('09:30')).toBe(34200)
    expect(toSeconds('09:30:15')).toBe(34215)
    expect(fromSeconds(34215)).toBe('09:30')
    expect(fromSeconds(34215, true)).toBe('09:30:15')
  })
})

describe('formatTime', () => {
  it('shows a time in either hour cycle, with seconds when the value has them', () => {
    expect(formatTime('14:05')).toBe('14:05')
    expect(formatTime('14:05', 12)).toBe('2:05 PM')
    expect(formatTime('00:00', 12)).toBe('12:00 AM')
    expect(formatTime('14:05:09')).toBe('14:05:09')
    expect(formatTime('14:05:09', 12)).toBe('2:05:09 PM')
  })

  it('has a pattern for each cycle', () => {
    expect(timePattern(24)).toBe('HH:mm')
    expect(timePattern(12, true)).toBe('h:mm:ss a')
  })
})

describe('timeInRange', () => {
  it('compares times with and without seconds', () => {
    expect(timeInRange('09:00', '09:00', '17:00')).toBe(true)
    expect(timeInRange('08:59:59', '09:00')).toBe(false)
    expect(timeInRange('17:00:01', undefined, '17:00')).toBe(false)
  })
})

describe('parseTime', () => {
  it('reads 24-hour times', () => {
    expect(parseTime('9')).toBe('09:00')
    expect(parseTime('930')).toBe('09:30')
    expect(parseTime('9.30')).toBe('09:30')
    expect(parseTime(' 14:05 ')).toBe('14:05')
  })

  it('reads 12-hour times', () => {
    expect(parseTime('9pm')).toBe('21:00')
    expect(parseTime('9:30 am')).toBe('09:30')
    expect(parseTime('12am')).toBe('00:00')
    expect(parseTime('12 PM')).toBe('12:00')
  })

  it('keeps typed seconds', () => {
    expect(parseTime('14:05:30')).toBe('14:05:30')
    expect(parseTime('2:05:30pm')).toBe('14:05:30')
  })

  it('returns null for text that is not a time', () => {
    for (const s of ['', 'noon', '24', '9:60', '9:30:60', '13pm', '0am']) expect(parseTime(s)).toBeNull()
  })
})

describe('formatDuration', () => {
  it('writes the units that are not zero, largest first', () => {
    expect(formatDuration(45 * 60)).toBe('45 min')
    expect(formatDuration(3600)).toBe('1 h')
    expect(formatDuration(8.5 * 3600)).toBe('8 h 30 min')
    expect(formatDuration(3 * 86400 + 9 * 3600)).toBe('3 d 9 h')
    expect(formatDuration(90)).toBe('1 min 30 s')
  })
})
