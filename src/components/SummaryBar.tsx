import { cx } from './ui'

/** One number of a SummaryBar. */
export interface SummaryItem {
  key: string
  label: string
  value: number
  /** Word after the number, for example "people". */
  unit?: string
  note: string
  /** `warn` colors the number amber (something needs attention), `good` green (nothing left to do). */
  tone?: 'warn' | 'good'
  active: boolean
  onClick: () => void
}

const toneClass = { warn: 'text-warn', good: 'text-ok' } as const

/**
 * The numbers at the top of a list, in one bordered bar instead of separate cards. Each number filters the list below;
 * the chosen one is marked. Two columns on a phone, all in one row from `lg`.
 */
export default function SummaryBar({ items, label = 'Summary' }: { items: readonly SummaryItem[]; label?: string }) {
  const odd = items.length % 2 === 1
  return (
    <section
      aria-label={label}
      className={cx(
        // The 1px gaps over the line color draw the dividers, whatever the number of rows and columns
        'grid grid-cols-2 gap-px overflow-hidden rounded-float bg-line shadow-card',
        items.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4',
      )}
    >
      {items.map((it, i) => (
        <button
          key={it.key}
          type="button"
          onClick={it.onClick}
          aria-pressed={it.active}
          className={cx(
            'relative flex min-w-0 cursor-pointer flex-col gap-0.5 px-4 py-3.5 text-left transition-colors md:px-5',
            odd && i === items.length - 1 && 'col-span-2 lg:col-span-1',
            it.active ? 'bg-accent-soft/50' : 'bg-surface hover:bg-panel',
          )}
        >
          <span className={cx('text-xs font-medium', it.active ? 'text-accent-ink' : 'text-muted')}>{it.label}</span>
          <span className="flex items-baseline gap-1.5">
            <span className={cx('tabular text-xl font-semibold tracking-tight', it.tone ? toneClass[it.tone] : 'text-ink')}>{it.value}</span>
            {it.unit && <span className="text-sm text-subtle">{it.unit}</span>}
          </span>
          <span className="text-xs text-subtle">{it.note}</span>
          {it.active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" aria-hidden />}
        </button>
      ))}
    </section>
  )
}
