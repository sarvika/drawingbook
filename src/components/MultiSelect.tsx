import { usePresence } from '../lib/motion'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { Avatar, caretAtEnd, cx } from './ui'

const PANEL_WIDTH = 300
const PANEL_MAX_HEIGHT = 340
const GAP = 4

export interface MultiSelectOption<V extends string | number = number> {
  id: V
  label: string
  code?: string | null
  /** The option is a person, shown with their avatar (`src`: the photo, when they have one). */
  person?: { src?: string | null }
}

interface MultiSelectProps<V extends string | number> {
  label: string
  allLabel: string
  options: readonly MultiSelectOption<V>[]
  value: readonly V[]
  onChange: (value: V[]) => void
  width?: string
  /** Toolbar use: the label is not shown above the button (it stays as the accessible name). */
  compact?: boolean
}

type PanelPosition = Pick<CSSProperties, 'left' | 'top' | 'bottom' | 'maxHeight'>

/**
 * Dropdown with a search box and checkboxes. An empty selection means "all".
 * The list is rendered on document.body so cards and dialogs that clip overflow do not cut it off.
 */
export default function MultiSelect<V extends string | number = number>({
  label,
  allLabel,
  options,
  value,
  onChange,
  width = 'w-56',
  compact = false,
}: MultiSelectProps<V>) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [pos, setPos] = useState<PanelPosition | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelPresence = usePresence(open)

  // Place the list under the button, or above it when there is not enough room below; keep it inside the window
  const place = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - GAP
    const above = r.top - GAP
    const up = below < Math.min(PANEL_MAX_HEIGHT, 220) && above > below
    const maxHeight = Math.max(160, Math.min(PANEL_MAX_HEIGHT, (up ? above : below) - 8))
    const left = Math.min(Math.max(8, r.left), window.innerWidth - PANEL_WIDTH - 8)
    setPos(up ? { left, bottom: window.innerHeight - r.top + GAP, maxHeight } : { left, top: r.bottom + GAP, maxHeight })
  }, [])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      const target = e.target as Node
      if (ref.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    // Escape closes only this list, not a dialog around it, and returns the focus to the button
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
        if (panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus()
      }
    }
    // On the way down (capture), so a panel around the list that stops the click from going further (a Filters panel does)
    // does not keep the list open when something else in it is clicked
    document.addEventListener('mousedown', close, true)
    document.addEventListener('keydown', esc)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', close, true)
      document.removeEventListener('keydown', esc)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  // In the list: Down and Up move between the search box and the options, Home and End go to the first and last option,
  // a letter typed on an option goes to the search box, and Tab closes the list with the focus back on the button
  const onPanelKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const panel = panelRef.current
    if (!panel || e.defaultPrevented) return
    const search = panel.querySelector<HTMLInputElement>('input')
    const items = [...panel.querySelectorAll<HTMLButtonElement>('[role="option"] button')]
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    const go = (el: HTMLElement | null | undefined) => {
      e.preventDefault()
      el?.focus()
    }
    if (e.key === 'ArrowDown') go(items[Math.min(at + 1, items.length - 1)])
    else if (e.key === 'ArrowUp') go(at <= 0 ? search : items[at - 1])
    else if ((e.key === 'Home' || e.key === 'End') && at >= 0) go(e.key === 'Home' ? items[0] : items[items.length - 1])
    else if (e.key === 'Tab') {
      setOpen(false)
      buttonRef.current?.focus()
    } else if (at >= 0 && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) search?.focus()
  }

  // On the closed button: a letter opens the list with the letter in the search box, Delete and Backspace clear the
  // choice. Enter and Space open it as a click does; Down and Up leave it closed
  const onButtonKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (open) return
    if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      setQ(e.key)
      setOpen(true)
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && value.length > 0) {
      e.preventDefault()
      onChange([])
    }
  }

  const toggle = (id: V) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  const shown = options.filter((o) => `${o.label} ${o.code ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  const summary = value.length === 0 ? allLabel : value.length === 1 ? options.find((o) => o.id === value[0])?.label ?? '1 selected' : `${value.length} selected`

  return (
    <div ref={ref} className={cx('relative flex flex-col gap-1.5', width)}>
      {!compact && <span className="text-sm font-medium text-ink-2">{label}</span>}
      <button
        ref={buttonRef}
        type="button"
        aria-label={compact ? label : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-keyshortcuts={value.length > 0 ? 'Delete' : undefined}
        onClick={() => {
          if (!open) setQ('')
          setOpen(!open)
        }}
        onKeyDown={onButtonKey}
        className={cx('group/field flex h-8 w-full cursor-pointer items-center gap-2 rounded-control border py-0 pl-3 pr-1 text-left transition-[background-color,box-shadow,border-color,transform] duration-150 active:scale-[0.99] motion-reduce:transition-none', open ? 'border-accent bg-field-bg ring-3 ring-accent/15' : value.length ? 'border-accent/50 bg-accent-soft/40 hover:bg-accent-soft/60' : 'border-transparent bg-ink/[0.045] hover:bg-ink/[0.07]')}
      >
        <span className={cx('flex-1 truncate', value.length ? 'font-medium text-ink' : 'text-subtle')}>{summary}</span>
        {value.length > 0 && (
          <span role="button" aria-label={`Clear ${label}`} onClick={(e) => { e.stopPropagation(); onChange([]) }} className="rounded-chip p-0.5 text-subtle hover:bg-line-soft">
            <X className="size-3.5" />
          </span>
        )}
        <span className={cx('grid size-6 flex-none place-items-center rounded-control transition-colors duration-150 motion-reduce:transition-none', open ? 'bg-accent-soft text-accent-ink' : 'bg-field-bg text-subtle shadow-pill group-hover/field:text-ink-2')}>
          <ChevronDown className={cx('size-4 transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-180')} aria-hidden />
        </span>
      </button>
      {panelPresence.mounted && pos && createPortal(
        <div
          ref={panelRef}
          data-closing={panelPresence.closing || undefined}
          className="list-in fixed z-[60] flex flex-col overflow-hidden rounded-float bg-surface shadow-menu ring-1 ring-ink/10"
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: PANEL_WIDTH, maxHeight: pos.maxHeight, transformOrigin: pos.bottom !== undefined ? 'bottom left' : 'top left', '--pop-dy': pos.bottom !== undefined ? '4px' : '-4px' } as CSSProperties}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={onPanelKey}
        >
          <label className="mx-1 mt-1 flex flex-none items-center gap-2 rounded-control bg-panel px-2.5">
            <Search className="size-4 text-subtle" aria-hidden />
            <input autoFocus value={q} onFocus={caretAtEnd} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${label.toLowerCase()}`} className="h-9 min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle" />
          </label>
          <ul role="listbox" aria-multiselectable="true" aria-label={label} className="min-h-0 flex-1 overflow-y-auto p-1">
            {shown.map((o) => {
              const on = value.includes(o.id)
              return (
                <li key={o.id} role="option" aria-selected={on}>
                  <button type="button" tabIndex={-1} onClick={() => toggle(o.id)} className="flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-item px-2.5 py-1.5 text-left text-sm outline-none transition-colors duration-100 hover:bg-ink/6 focus-visible:bg-ink/6 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40 max-sm:min-h-11">
                    <span className={cx('grid size-4 flex-none place-items-center rounded-chip border', on ? 'border-accent bg-accent text-on-accent' : 'border-line-strong')}>
                      {on && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    {o.person && <Avatar name={o.label} src={o.person.src} size={20} />}
                    <span className="flex-1 truncate">{o.label}</span>
                    {o.code && <span className="rounded-chip bg-ink/5 px-1.5 py-px font-mono text-xs text-subtle">{o.code}</span>}
                  </button>
                </li>
              )
            })}
            {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-subtle">No matches</li>}
          </ul>
          {value.length > 0 && (
            <div className="flex flex-none justify-between bg-panel px-3 py-2 text-xs">
              <span className="text-subtle">{value.length} selected</span>
              <button type="button" onClick={() => onChange([])} className="cursor-pointer font-medium text-accent hover:underline">Clear</button>
            </div>
          )}
        </div>,
        document.body,
      )}
    </div>
  )
}
