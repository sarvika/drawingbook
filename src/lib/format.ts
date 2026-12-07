import { addMonths, format, isThisYear, isToday, isYesterday, parseISO, subMonths } from 'date-fns'

export const monthKey = (d: Date): string => format(d, 'yyyy-MM')
export const currentMonth = (): string => monthKey(new Date())
export const monthLabel = (key: string): string => format(parseISO(`${key}-01`), 'MMMM yyyy')
export const prevMonth = (key: string): string => monthKey(subMonths(parseISO(`${key}-01`), 1))
export const nextMonth = (key: string): string => monthKey(addMonths(parseISO(`${key}-01`), 1))
export const lastMonths = (n: number): string[] => Array.from({ length: n }, (_, i) => monthKey(subMonths(new Date(), i)))

export const dayLabel = (iso: string): string => format(parseISO(iso), 'EEE d MMM')
export const shortDate = (iso: string | null | undefined): string => (iso ? format(parseISO(iso), 'd MMM yyyy') : '—')
/** A date range: 1 Jan 2026 – 31 Mar 2026, or 1 Jan 2026 – open without an end. */
export const dateRange = (start: string, end: string | null | undefined): string => `${shortDate(start)} – ${end ? shortDate(end) : 'open'}`
export const today = (): string => format(new Date(), 'yyyy-MM-dd')
/** A date as yyyy-MM-dd */
export const isoDate = (d: Date): string => format(d, 'yyyy-MM-dd')

/** A moment in the local zone, in 12-hour time: "Today, 4:12 PM", "Yesterday, 6:40 PM", "Mon 24 Nov, 11:05 AM", "24 Nov 2025, 9:30 AM". */
export const stamp = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  const time = format(d, 'h:mm a')
  if (isToday(d)) return `Today, ${time}`
  if (isYesterday(d)) return `Yesterday, ${time}`
  return `${format(d, isThisYear(d) ? 'EEE d MMM' : 'd MMM yyyy')}, ${time}`
}
/** The full line for a tooltip: "Monday, 24 November 2026 at 4:12:07 PM". */
export const stampLong = (iso: string): string => format(new Date(iso), "EEEE, d MMMM yyyy 'at' h:mm:ss a")

export const initials = (name = ''): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('')
