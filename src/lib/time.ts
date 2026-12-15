import { format } from 'date-fns'

/** 24-hour time (14:30) or 12-hour time with AM and PM (2:30 PM). Values are 24-hour either way. */
export type HourCycle = 12 | 24

export const DAY_SECONDS = 24 * 60 * 60

/** Seconds since midnight of an HH:mm or HH:mm:ss time. */
export function toSeconds(time: string): number {
  const [h = 0, m = 0, s = 0] = time.split(':').map(Number)
  return h * 3600 + m * 60 + s
}

/** HH:mm, or HH:mm:ss with `withSeconds`, of a count of seconds since midnight. */
export function fromSeconds(seconds: number, withSeconds = false): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return withSeconds ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}`
}

/** Minutes since midnight of an HH:mm time. */
export const toMinutes = (time: string): number => Math.floor(toSeconds(time) / 60)

/** HH:mm of a count of minutes since midnight. */
export const fromMinutes = (minutes: number): string => fromSeconds(minutes * 60)

/** The current time as HH:mm, or HH:mm:ss with `withSeconds`. */
export const nowTime = (withSeconds = false): string => format(new Date(), withSeconds ? 'HH:mm:ss' : 'HH:mm')

/** date-fns pattern of a time in an hour cycle: `HH:mm`, `h:mm a`, and `:ss` with seconds. */
export const timePattern = (cycle: HourCycle = 24, seconds = false): string =>
  cycle === 12 ? (seconds ? 'h:mm:ss a' : 'h:mm a') : seconds ? 'HH:mm:ss' : 'HH:mm'

/** An HH:mm or HH:mm:ss time as shown in an hour cycle: 14:30 or 2:30 PM. Seconds show when the value has them. */
export function formatTime(time: string, cycle: HourCycle = 24): string {
  const t = toSeconds(time)
  return format(new Date(2000, 0, 1, Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60), timePattern(cycle, time.length > 5))
}

/** Whether a time is within `min`–`max` (each HH:mm or HH:mm:ss; either may be left out). */
export const timeInRange = (time: string, min?: string, max?: string): boolean =>
  (!min || toSeconds(time) >= toSeconds(min)) && (!max || toSeconds(time) <= toSeconds(max))

/**
 * A typed time as HH:mm (HH:mm:ss when seconds are typed), or null when it is not one. Takes 24-hour and 12-hour
 * forms: `9`, `0930`, `9:30`, `9.30`, `14:05`, `14:05:30`, `9pm`, `9:30 am`, `12am` (00:00), `12 pm` (12:00).
 */
export function parseTime(text: string): string | null {
  const s = text.trim().toLowerCase().replace(/\s+/g, '')
  const m = /^(\d{1,2})(?:[:.]?(\d{2}))?(?:[:.](\d{2}))?(a|am|p|pm)?$/.exec(s)
  if (!m) return null
  let h = Number(m[1])
  const min = m[2] ? Number(m[2]) : 0
  const sec = m[3] ? Number(m[3]) : null
  const half = m[4]?.[0]
  if (min > 59 || (sec !== null && sec > 59)) return null
  if (half) {
    if (h < 1 || h > 12) return null
    h = (h % 12) + (half === 'p' ? 12 : 0)
  } else if (h > 23) {
    return null
  }
  return fromSeconds(h * 3600 + min * 60 + (sec ?? 0), sec !== null)
}

/** A length of time in seconds as words, largest unit first: `45 min`, `8 h 30 min`, `3 d 9 h`, `1 min 30 s`. */
export function formatDuration(seconds: number): string {
  const units: [number, string][] = [
    [Math.floor(seconds / 86400), 'd'],
    [Math.floor((seconds % 86400) / 3600), 'h'],
    [Math.floor((seconds % 3600) / 60), 'min'],
    [seconds % 60, 's'],
  ]
  const parts = units.filter(([n]) => n > 0).map(([n, u]) => `${n} ${u}`)
  return parts.length ? parts.join(' ') : '0 min'
}
