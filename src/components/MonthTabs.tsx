import { type KeyboardEvent } from 'react'
import { format, parseISO } from 'date-fns'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { currentMonth, nextMonth, prevMonth } from '../lib/format'
import { useMonthKeys } from '../lib/monthKeys'
import { Button, cx } from './ui'
import { MonthPicker } from './DatePicker'
import SlideText from './SlideText'

/**
 * Month switcher: one soft pill with a previous arrow, the month and year (they open a month grid) and a next arrow;
 * a "This month" chip slides in beside it when you are away from the current month. The next month is unavailable when
 * it would be in the future. Stepping slides the month toward the side you moved; Left and Right step it from the
 * keyboard. A change of month is announced once, politely, for screen readers.
 */
interface MonthTabsProps {
  value: string
  onChange: (month: string) => void
}

const step = 'group/step grid size-7 max-sm:size-10 cursor-pointer place-items-center rounded-full text-ink-2 transition-[background-color,box-shadow,transform,color] duration-150 hover:bg-surface hover:text-ink hover:shadow-card active:scale-[0.94] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:shadow-none disabled:active:scale-100 motion-reduce:transition-none'

export default function MonthTabs({ value, onChange }: MonthTabsProps) {
  const now = currentMonth()
  const date = parseISO(`${value}-01`)
  const order = date.getFullYear() * 12 + date.getMonth()
  const atLatest = value >= now
  const away = value !== now
  useMonthKeys(value, onChange)

  // Left and Right step the month while the pill has focus; keys pressed inside the month grid (drawn elsewhere in the page) are not ours
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.target as Node)) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      onChange(prevMonth(value))
    } else if (e.key === 'ArrowRight' && !atLatest) {
      e.preventDefault()
      onChange(nextMonth(value))
    }
  }

  return (
    <div className="flex items-center" role="group" aria-label="Month" onKeyDown={onKeyDown}>
      <div className="month-pill flex h-8 items-center rounded-full bg-tonal p-0.5 max-sm:h-11">
        <button type="button" aria-label="Previous month" title="Previous month" className={step} onClick={() => onChange(prevMonth(value))}>
          <ChevronLeft className="size-4 transition-transform duration-150 group-hover/step:-translate-x-0.5 motion-reduce:transition-none" aria-hidden />
        </button>
        <MonthPicker
          value={value}
          max={now}
          onChange={onChange}
          className="group flex h-7 w-[9.75rem] max-sm:h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-sm tracking-tight transition-[background-color,box-shadow,transform] duration-150 hover:bg-surface hover:shadow-card active:scale-[0.98] aria-expanded:bg-surface aria-expanded:shadow-card motion-reduce:transition-none"
        >
          <SlideText value={format(date, 'MMMM')} order={order} className="font-semibold text-ink" />
          <SlideText value={format(date, 'yyyy')} order={date.getFullYear()} className="tabular text-subtle" />
          <ChevronDown className="size-3.5 flex-none text-icon transition-transform duration-150 group-aria-expanded:rotate-180 motion-reduce:transition-none" aria-hidden />
        </MonthPicker>
        <button type="button" aria-label="Next month" title={atLatest ? 'No later month yet' : 'Next month'} className={step} disabled={atLatest} onClick={() => onChange(nextMonth(value))}>
          <ChevronRight className="size-4 transition-transform duration-150 group-hover/step:translate-x-0.5 group-disabled/step:translate-x-0 motion-reduce:transition-none" aria-hidden />
        </button>
      </div>
      {/* The chip is always in the page but folded to nothing at the current month, so it can slide open and shut */}
      <div className={cx('grid transition-[grid-template-columns,opacity] duration-200 ease-out motion-reduce:transition-none', away ? 'grid-cols-[1fr] opacity-100' : 'grid-cols-[0fr] opacity-0')} aria-hidden={!away}>
        <div className="overflow-hidden">
          <div className="pl-2">
            <Button size="sm" variant="ghost" tabIndex={away ? 0 : -1} className="whitespace-nowrap" onClick={() => onChange(now)}>
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />This month
            </Button>
          </div>
        </div>
      </div>
      <span className="sr-only" role="status">Showing {format(date, 'MMMM yyyy')}</span>
    </div>
  )
}
