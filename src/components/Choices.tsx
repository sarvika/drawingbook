import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, type LucideIcon } from 'lucide-react'
import { Button, Textarea, cx } from './ui'

/* ---------- ChipGroup ---------- */

export interface ChipGroupItem {
  value: string
  label: ReactNode
  icon?: LucideIcon
  disabled?: boolean
}

interface ChipGroupProps {
  items: readonly ChipGroupItem[]
  /** Runs with the item's value when it is picked. */
  onPick: (value: string) => void
  /** The group's name for screen readers, for example "Suggested questions" or "Saved searches". */
  label: string
  /** Values shown as on (a check and the indigo fill), for chips that switch something on and off. */
  selected?: readonly string[]
  /** `wrap` (default) wraps onto more lines; `scroll` keeps one line that scrolls sideways. */
  layout?: 'wrap' | 'scroll'
  className?: string
}

/**
 * A row of pills to pick from: suggested questions, quick filters, saved searches. One Tab stop: the arrow keys move
 * between pills, Home and End jump, and Enter or Space picks. With `selected` the pills are toggles and show which are on.
 */
export function ChipGroup({ items, onPick, label, selected, layout = 'wrap', className }: ChipGroupProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [focusAt, setFocusAt] = useState(0)
  const enabled = items.flatMap((it, i) => (it.disabled ? [] : [i]))
  const tabbable = enabled.includes(focusAt) ? focusAt : (enabled[0] ?? -1)

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = enabled.indexOf(tabbable)
    if (at < 0) return
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? enabled[(at + 1) % enabled.length]
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? enabled[(at - 1 + enabled.length) % enabled.length]
      : e.key === 'Home' ? enabled[0]
      : e.key === 'End' ? enabled[enabled.length - 1]
      : undefined
    if (next === undefined) return
    e.preventDefault()
    setFocusAt(next)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="toolbar"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx('flex gap-2', layout === 'wrap' ? 'flex-wrap' : 'overflow-x-auto [scrollbar-width:none]', className)}
    >
      {items.map((it, i) => {
        const on = selected?.includes(it.value) ?? false
        const Icon = on ? Check : it.icon
        return (
          <button
            key={it.value}
            ref={(el) => { refs.current[i] = el }}
            type="button"
            tabIndex={i === tabbable ? 0 : -1}
            disabled={it.disabled}
            aria-pressed={selected ? on : undefined}
            onFocus={() => setFocusAt(i)}
            onClick={() => onPick(it.value)}
            className={cx(
              'inline-flex h-8 max-w-full flex-none cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium ring-1 ring-inset transition-[background-color,color,scale] duration-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
              on ? 'bg-accent-soft text-accent-ink ring-info-line hover:brightness-95' : 'bg-surface text-ink-2 ring-ink/14 hover:bg-hover hover:text-ink',
            )}
          >
            {Icon && <Icon className={cx('size-3.5 flex-none', !on && 'text-icon')} aria-hidden />}
            <span className="min-w-0 truncate">{it.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ---------- OptionGroup ---------- */

export interface OptionGroupItem {
  value: string
  label: ReactNode
  /** A line under the label that says what choosing it means. */
  description?: ReactNode
  disabled?: boolean
}

export interface OptionGroupAnswer {
  /** The chosen values: one for a single choice, any number for `multiple`. */
  values: string[]
  /** The text of the note field, when it has one. */
  note?: string
}

interface OptionGroupProps {
  options: readonly OptionGroupItem[]
  /** The question, shown above the options and used as the group's name. */
  label: ReactNode
  /** Any number of options can be chosen (checkboxes); otherwise one (radio buttons). */
  multiple?: boolean
  /** The chosen values, when the caller keeps them. */
  value?: readonly string[]
  /** The values chosen at the start, when the group keeps them itself. */
  defaultValue?: readonly string[]
  onChange?: (values: string[]) => void
  /** Adds a text field under the options, for a reason or a detail. The string is its label. */
  note?: string
  /**
   * Adds a submit button. Once submitted, the group shows the answer and can no longer change, for a question asked
   * once (in a form step, or by an assistant). Without it the group is an ordinary setting.
   */
  onSubmit?: (answer: OptionGroupAnswer) => void
  submitLabel?: string
  /** Shows the chosen options only, without the controls. */
  readOnly?: boolean
  className?: string
}

/**
 * A question with a few answers, each with a line that explains it: a plan to pick, how to handle duplicates, which
 * records to include. The options are boxes with a radio button (one answer) or a checkbox (several); the whole box is
 * the target. The arrow keys move between radio options, as in any radio group. With `onSubmit` it is asked once:
 * after the answer is sent it shows the answer and locks.
 */
export function OptionGroup({ options, label, multiple = false, value, defaultValue, onChange, note, onSubmit, submitLabel = 'Submit', readOnly = false, className }: OptionGroupProps) {
  const name = useId()
  const [own, setOwn] = useState<string[]>(() => [...(defaultValue ?? [])])
  const [noteText, setNoteText] = useState('')
  const [sent, setSent] = useState(false)
  const chosen = value ? [...value] : own
  const locked = readOnly || sent

  const set = (values: string[]) => {
    if (!value) setOwn(values)
    onChange?.(values)
  }
  const toggle = (v: string) => set(multiple ? (chosen.includes(v) ? chosen.filter((x) => x !== v) : [...chosen, v]) : [v])

  const submit = () => {
    if (chosen.length === 0) return
    setSent(true)
    onSubmit?.({ values: chosen, note: note ? noteText.trim() || undefined : undefined })
  }

  if (locked) {
    const picked = options.filter((o) => chosen.includes(o.value))
    return (
      <div className={cx('flex flex-col gap-2', className)}>
        <div className="text-sm font-medium text-ink">{label}</div>
        <ul className="flex flex-col gap-1.5">
          {picked.map((o) => (
            <li key={o.value} className="flex items-start gap-2 text-sm text-ink-2">
              <Check className="mt-0.5 size-4 flex-none text-ok" aria-hidden />
              <span>{o.label}</span>
            </li>
          ))}
          {picked.length === 0 && <li className="text-sm text-subtle">No answer</li>}
        </ul>
        {note && noteText.trim() && <p className="text-sm text-muted">{noteText.trim()}</p>}
      </div>
    )
  }

  return (
    <fieldset className={cx('flex min-w-0 flex-col gap-2.5', className)}>
      <legend className="mb-2.5 text-sm font-medium text-ink">{label}</legend>
      <div className="flex flex-col gap-2">
        {options.map((o) => {
          const on = chosen.includes(o.value)
          return (
            <label
              key={o.value}
              className={cx(
                'flex cursor-pointer items-start gap-3 rounded-control border px-3.5 py-2.5 transition-[background-color,border-color] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                on ? 'border-accent bg-accent-soft/60' : 'border-line bg-surface hover:bg-hover',
                o.disabled && 'cursor-not-allowed opacity-50',
              )}
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={name}
                value={o.value}
                checked={on}
                disabled={o.disabled}
                onChange={() => toggle(o.value)}
                className="mt-0.5 focus-visible:outline-none"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium text-ink">{o.label}</span>
                {o.description && <span className="text-xs text-subtle">{o.description}</span>}
              </span>
            </label>
          )
        })}
      </div>
      {note && (
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          {note}
          <Textarea autosize rows={2} maxRows={6} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
        </label>
      )}
      {onSubmit && (
        <div>
          <Button variant="primary" disabled={chosen.length === 0} onClick={submit}>{submitLabel}</Button>
        </div>
      )}
    </fieldset>
  )
}
