import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronRight, Copy, type LucideIcon } from 'lucide-react'
import { Link } from '../lib/routing'
import { Collapse, IconButton, Button, announce, cx } from './ui'

/* ---------- FieldList ---------- */

export interface FieldListItem {
  key?: string
  label: ReactNode
  /** The value. Empty (`null`, `undefined` or '') shows a dash. */
  value: ReactNode
  /** Takes the whole row, for a long value such as a description or an address. */
  wide?: boolean
}

const fieldColumns = { 1: 'grid-cols-1', 2: 'grid-cols-1 sm:grid-cols-2', 3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' } as const

/**
 * The facts of one record as label and value pairs: an order's customer, total and status; a person's team and role.
 * Labels are small and gray above their values, so long values wrap without a fixed label column. On narrow screens
 * the columns become one. Inside a `Card` it is the body of a record card; in a `SidePanel`, the details of the chosen row.
 */
export function FieldList({ items, columns = 2, className }: { items: readonly FieldListItem[]; columns?: 1 | 2 | 3; className?: string }) {
  return (
    <dl className={cx('grid gap-x-6 gap-y-3', fieldColumns[columns], className)}>
      {items.map((it, i) => (
        <div key={it.key ?? i} className={cx('flex min-w-0 flex-col gap-0.5', it.wide && 'col-span-full')}>
          <dt className="text-xs text-subtle">{it.label}</dt>
          <dd className="tabular min-w-0 text-sm text-ink [overflow-wrap:anywhere]">{it.value === null || it.value === undefined || it.value === '' ? <span className="text-faint">—</span> : it.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------- LinkList ---------- */

export interface LinkListItem {
  key?: string
  title: ReactNode
  /** The address. One that starts with `/` goes through the app's router; others open in a new tab. */
  href: string
  /** A line or two from the page, under the title. */
  snippet?: ReactNode
  /** Shown after the host, such as a date or a type. */
  meta?: ReactNode
}

const hostOf = (href: string): string | null => {
  try {
    return new URL(href).host.replace(/^www\./, '')
  } catch {
    return null
  }
}

/**
 * A list of links with where each one goes: related records, attachments, references, the sources of a summary. Each
 * row has the title (the link), the site or path, and an optional snippet. `numbered` puts a number before each row,
 * for sources cited by number in the text above ([1], [2]).
 */
export function LinkList({ items, numbered = false, label, className }: { items: readonly LinkListItem[]; numbered?: boolean; /** The list's name for screen readers, such as "Sources". */ label?: string; className?: string }) {
  const List = numbered ? 'ol' : 'ul'
  return (
    <List aria-label={label} className={cx('flex flex-col gap-1', className)}>
      {items.map((it, i) => {
        const internal = it.href.startsWith('/')
        const host = internal ? it.href : hostOf(it.href)
        const linkClass = 'font-medium text-ink underline decoration-ink/20 underline-offset-[3px] transition-colors group-hover/link:text-accent group-hover/link:decoration-current'
        return (
          <li key={it.key ?? i} className="group/link -mx-2 flex gap-2.5 rounded-control px-2 py-1.5 hover:bg-ink/[0.035]">
            {numbered && <span className="tabular mt-px grid size-5 flex-none place-items-center rounded-chip bg-ink/[0.06] text-xs font-medium text-muted">{i + 1}</span>}
            <div className="flex min-w-0 flex-col gap-0.5 text-sm">
              {internal ? (
                <Link to={it.href} className={linkClass}>{it.title}</Link>
              ) : (
                <a href={it.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{it.title}<span className="sr-only"> (opens in a new tab)</span></a>
              )}
              {(host || it.meta) && (
                <span className="flex min-w-0 gap-1.5 text-xs text-subtle">
                  {host && <span className="truncate">{host}</span>}
                  {host && it.meta && <span aria-hidden>·</span>}
                  {it.meta && <span className="flex-none">{it.meta}</span>}
                </span>
              )}
              {it.snippet && <span className="line-clamp-2 text-xs text-muted">{it.snippet}</span>}
            </div>
          </li>
        )
      })}
    </List>
  )
}

/* ---------- Disclosure ---------- */

interface DisclosureProps {
  /** The text of the toggle. */
  label: ReactNode
  children: ReactNode
  /** Open or closed, when the caller keeps it. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** An icon before the label. */
  icon?: LucideIcon
  /** Something after the label, such as a count or a duration. */
  meta?: ReactNode
  className?: string
}

/**
 * Content behind a toggle: advanced settings, the raw data of a record, the working behind an answer. The toggle is a
 * quiet button with a chevron that turns when open; the content slides open under it (`Collapse`).
 */
export function Disclosure({ label, children, open, defaultOpen = false, onOpenChange, icon: Icon, meta, className }: DisclosureProps) {
  const [own, setOwn] = useState(defaultOpen)
  const shown = open ?? own
  const id = useId()
  const toggle = () => {
    if (open === undefined) setOwn(!shown)
    onOpenChange?.(!shown)
  }
  return (
    <div className={cx('flex flex-col', className)}>
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={id}
        onClick={toggle}
        className="-mx-1.5 inline-flex h-7 cursor-pointer items-center gap-1.5 self-start rounded-chip px-1.5 text-sm font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink"
      >
        {Icon && <Icon className="size-3.5 flex-none" aria-hidden />}
        {label}
        {meta && <span className="font-normal text-subtle">{meta}</span>}
        <ChevronRight className={cx('size-3.5 flex-none transition-transform duration-150 motion-reduce:transition-none', shown && 'rotate-90')} aria-hidden />
      </button>
      <Collapse open={shown}>
        <div id={id} className="pt-1.5">{children}</div>
      </Collapse>
    </div>
  )
}

/* ---------- CopyButton ---------- */

const COPIED_MS = 1600

interface CopyButtonProps {
  /** The text to copy, or a function that returns it at the time of the click. */
  value: string | (() => string)
  /** The button's name, also its tooltip. */
  label?: string
  /** Shows the label next to the icon; otherwise the button is the icon only. */
  showLabel?: boolean
  size?: 'sm' | 'md'
  variant?: 'ghost' | 'secondary'
  className?: string
}

/**
 * Copies a value: an id, a link, a code, a message. The icon turns into a check for 1.6 seconds and "Copied" is read
 * out; if the browser refuses, "Couldn’t copy" is read out instead.
 */
export function CopyButton({ value, label = 'Copy', showLabel = false, size = 'sm', variant = 'ghost', className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof value === 'function' ? value() : value)
      setCopied(true)
      announce('Copied')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), COPIED_MS)
    } catch {
      announce('Couldn’t copy')
    }
  }
  const Icon = copied ? Check : Copy
  const icon = <Icon className={cx(size === 'sm' ? 'size-3.5' : 'size-4', copied && 'text-ok')} aria-hidden />
  return showLabel ? (
    <Button size={size} variant={variant} onClick={copy} className={className}>
      {icon}
      {copied ? 'Copied' : label}
    </Button>
  ) : (
    <IconButton label={label} size={size} variant={variant} onClick={copy} className={className}>
      {icon}
    </IconButton>
  )
}

/* ---------- CodeBlock ---------- */

/**
 * Code or data shown as written, in Geist Mono on a tint: a JSON payload, a tool call's arguments, a command. Long lines
 * scroll sideways. It shows text only; to highlight a language, use `Markdown` with a `highlight` function.
 */
export function CodeBlock({ children, label }: { children: string; /** The block's name for screen readers, such as "Response". */ label?: string }) {
  return (
    <pre aria-label={label} className="overflow-x-auto rounded-control bg-ink/[0.045] px-3 py-2 font-mono text-xs leading-relaxed text-ink-2">
      {children}
    </pre>
  )
}

/* ---------- ListButton ---------- */

/**
 * A row of a list that opens or picks something on the same page: a conversation in a side list, a saved view, a file in
 * a picker. `current` marks the one on show, with the accent tint and `aria-current`. The title is cut to one line;
 * `detail` sits at the right, such as a date. For rows that go to another page, use `LinkList` or links.
 */
export function ListButton({ children, detail, icon: Icon, current = false, onClick }: {
  children: ReactNode
  detail?: ReactNode
  icon?: LucideIcon
  current?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-current={current || undefined}
      onClick={onClick}
      className="flex w-full cursor-pointer items-baseline gap-2 rounded-control px-3 py-2 text-left text-sm text-ink-2 transition-colors hover:bg-ink/5 aria-[current]:bg-accent-soft aria-[current]:text-accent-ink"
    >
      {Icon && <Icon className="size-4 flex-none self-center text-subtle" strokeWidth={1.9} aria-hidden />}
      <span className="min-w-0 flex-1 truncate font-medium">{children}</span>
      {detail && <span className="flex-none text-xs text-subtle">{detail}</span>}
    </button>
  )
}
