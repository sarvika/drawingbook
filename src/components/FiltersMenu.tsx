import { useRef, useState, type ReactNode } from 'react'
import { format, parseISO } from 'date-fns'
import { DateInput } from './DatePicker'
import { AppliedFilters, FiltersButton, PillRow } from './Filters'
import MultiSelect from './MultiSelect'
import Popover from './Popover'
import { Select, cx } from './ui'
import { useEscapeClears } from '../lib/shortcutHelp'

/** A filter with a list of values; an empty value means "any" (the `any` label, such as "All departments"). */
export interface SelectField {
  kind: 'select'
  key: string
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly { value: string; label: string; /** A heading the value is listed under (a team for its members). */ group?: string }[]
  /** What the empty value is called in the list and what the label says while nothing is chosen. */
  any: string
  /** A search box in the list; for a long list. */
  searchable?: boolean
}

/** A filter with a few exclusive choices as pills. It is on when the value is not `initial`. */
export interface PillsField {
  kind: 'pills'
  key: string
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly { key: string; label: string; n?: number }[]
  /** The value that means the filter is off. */
  initial: string
  /** A pills field can be left out for a while (a filter that only applies in some months). */
  hidden?: boolean
}

/** A filter with a list of values of which several can be chosen; empty means all. */
export interface MultiField {
  kind: 'multi'
  key: string
  label: string
  value: readonly string[]
  onChange: (value: string[]) => void
  options: readonly { value: string; label: string }[]
  /** What an empty choice is called ("All departments"). */
  any: string
}

/** A filter with one day to pick; empty means any day. */
export interface DateField {
  kind: 'date'
  key: string
  label: string
  /** An ISO date (2026-11-12), or '' for none. */
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  /** What the field says while no day is picked. */
  placeholder?: string
}

/** A filter the page draws itself (several controls); the menu only asks whether it is on, what its chip says and how to clear it. */
export interface CustomField {
  kind: 'custom'
  key: string
  label: string
  on: boolean
  /** What the chip says while it is on. */
  chip: string
  clear: () => void
  render: () => ReactNode
}

export type FilterField = SelectField | PillsField | MultiField | DateField | CustomField

const isOn = (f: FilterField) => (f.kind === 'custom' ? f.on : f.kind === 'select' || f.kind === 'date' ? f.value !== '' : f.kind === 'multi' ? f.value.length > 0 : f.value !== f.initial)
const off = (f: FilterField) => (f.kind === 'custom' ? f.clear() : f.kind === 'multi' ? f.onChange([]) : f.kind === 'select' || f.kind === 'date' ? f.onChange('') : f.onChange(f.initial))
const labelOf = (f: FilterField) => {
  if (f.kind === 'custom') return f.chip
  if (f.kind === 'date') return format(parseISO(f.value), 'EEE d MMM')
  if (f.kind === 'select') return f.options.find((o) => o.value === f.value)?.label ?? f.value
  if (f.kind === 'multi') {
    const names = f.value.map((v) => f.options.find((o) => o.value === v)?.label ?? v)
    return names.length > 2 ? `${names[0]} +${names.length - 1}` : names.join(', ')
  }
  return f.options.find((o) => o.key === f.value)?.label ?? f.value
}

/** The filters that are on, as chips (`AppliedFilters`): a page puts them under its toolbar. Nothing is drawn while no filter is on. */
export function FilterChips({ fields, onClear }: { fields: readonly FilterField[]; onClear?: () => void }) {
  const active = fields.filter((f) => isOn(f) && !(f.kind === 'pills' && f.hidden))
  if (active.length === 0) return null
  return (
    <AppliedFilters
      items={active.map((f) => ({ key: f.key, text: `${f.label}: ${labelOf(f)}` }))}
      onRemove={(key) => { const f = fields.find((x) => x.key === key); if (f) off(f) }}
      onClear={onClear ?? (() => active.forEach(off))}
    />
  )
}

/** How many of the fields are on. */
export const countFilters = (fields: readonly FilterField[]) => fields.filter((f) => isOn(f) && !(f.kind === 'pills' && f.hidden)).length

interface FiltersMenuProps {
  fields: readonly FilterField[]
  /** What "Clear all" does; by default each field is set back to off. */
  onClear?: () => void
  /** The line at the foot of the panel ("Showing 9 of 9 people"). */
  summary?: ReactNode
  /** The panel's width in pixels. */
  width?: number
  /** The panel's fixed height in pixels; it never grows with its content, the fields scroll between a fixed header and footer. */
  height?: number
  /** Open from outside (a key): the panel is then controlled by the page. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

/**
 * The Filters button of every list and its panel: the one place a page's filters live (see docs/controls.md).
 * A page gives it the fields: a list of values (a dropdown in the panel, with a search box when it is long), a list of
 * which several can be chosen (a multiple choice with check boxes), or a few choices (pills). The button counts the filters that are on; the panel has the fields, the summary line, Clear all and
 * Done. The panel hangs from the button like Sort & group and Export do.
 */
export default function FiltersMenu({ fields, onClear, summary, width = 400, height = 520, open: openProp, onOpenChange }: FiltersMenuProps) {
  const [own, setOwn] = useState(false)
  const open = openProp ?? own
  const setOpen = (o: boolean) => (onOpenChange ? onOpenChange(o) : setOwn(o))
  const button = useRef<HTMLButtonElement>(null)
  const [opened, setOpened] = useState(0)
  const shown = fields.filter((f) => !(f.kind === 'pills' && f.hidden))
  const count = countFilters(fields)
  const clear = onClear ?? (() => shown.forEach((f) => isOn(f) && off(f)))
  // Escape clears the filters that are on (while the panel is open it closes the panel instead)
  useEscapeClears(count > 0 && !open, clear)
  return (
    <>
      <FiltersButton buttonRef={button} open={open} count={count} onClick={() => { if (!open) setOpened((n) => n + 1); setOpen(!open) }} />
      <Popover open={open} onClose={() => setOpen(false)} anchor={button} label="Filters" width={width} height={height}>
        <div key={opened} className="flex h-full min-h-0 flex-col">
          <div className="row-in shrink-0 border-b border-line-soft px-4 py-3 text-sm font-semibold text-ink">Filters</div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <div className="flex flex-col gap-3.5">
              {shown.map((f, i) => (
                <div key={f.key} className="row-in" style={{ animationDelay: `${(i + 1) * 45}ms` }}>
                  {f.kind === 'select' ? (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-subtle">{f.label}</span>
                      <Select aria-label={f.label} searchable={f.searchable} className="h-8! w-full text-sm" value={f.value} onChange={(e) => f.onChange(e.target.value)}>
                        <option value="">{f.any}</option>
                        {f.options.some((o) => o.group)
                          ? [...new Set(f.options.map((o) => o.group ?? ''))].map((g) => (
                              <optgroup key={g} label={g || 'Other'}>
                                {f.options.filter((o) => (o.group ?? '') === g).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                              </optgroup>
                            ))
                          : f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </Select>
                    </div>
                  ) : f.kind === 'custom' ? (
                f.render()
              ) : f.kind === 'date' ? (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-subtle">{f.label}</span>
                      <DateInput value={f.value} onChange={(e) => f.onChange(e.target.value)} min={f.min} max={f.max} placeholder={f.placeholder ?? 'Any day'} className="h-8! w-full text-sm" />
                    </div>
                  ) : f.kind === 'multi' ? (
                    <MultiSelect<string> label={f.label} allLabel={f.any} width="w-full" options={f.options.map((o) => ({ id: o.value, label: o.label }))} value={f.value} onChange={f.onChange} />
                  ) : (
                    <PillRow label={f.label} value={f.value} onChange={f.onChange} options={f.options} />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="row-in flex shrink-0 items-center justify-between gap-3 border-t border-line-soft bg-surface px-4 py-2.5">
            <span className="text-xs text-subtle" aria-live="polite">{summary}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={count === 0} onClick={clear} className="inline-flex h-7 cursor-pointer items-center rounded-control px-2 text-xs font-medium text-subtle transition-colors hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:text-subtle">Clear all</button>
              <button type="button" onClick={() => { setOpen(false); button.current?.focus() }} className={cx('h-7 cursor-pointer rounded-control bg-primary px-3 text-sm font-medium text-on-primary shadow-pill transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 active:scale-95 max-sm:h-9 motion-reduce:transition-none motion-reduce:hover:translate-y-0')}>Done</button>
            </div>
          </div>
        </div>
      </Popover>
    </>
  )
}
