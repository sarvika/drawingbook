import { createPortal } from 'react-dom'
import SideScrollArea from './SideScrollArea'
import { boxLayout, type StackGap } from './Stack'
import { type Ref, Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type DragEvent, type FocusEvent, type WheelEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type AnchorHTMLAttributes, type TdHTMLAttributes, type ThHTMLAttributes, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link, type LinkProps } from '../lib/routing'
import { AlertTriangle, ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, CloudOff, FileSpreadsheet, Inbox, Info, RefreshCw, Search, TrendingDown, TrendingUp, Upload, X, type LucideIcon } from 'lucide-react'
import { initials } from '../lib/format'
import { MOTION, usePresence, useReducedMotion } from '../lib/motion'
import { ROW_BAR, useRowHighlight } from '../lib/useRowHighlight'
import { useLazyRows } from '../lib/useLazyRows'
import { fitHeight } from '../lib/autosize'

type ClassValue = string | false | null | undefined

export const cx = (...c: ClassValue[]): string => c.filter(Boolean).join(' ')

/*
 * Buttons: raised surfaces (a white outlined secondary, a primary with a top highlight and a sheen), 10px corners, a one-pixel lift on hover, a press shrink and small icon motion (base.css). The focus ring is the app-wide
 * outline. `btn` is the hook the icon motion in base.css looks for.
 */
const buttonBase =
  'btn relative inline-flex select-none items-center justify-center gap-1.5 rounded-item font-medium whitespace-nowrap cursor-pointer transition-[translate,scale,box-shadow,background-color,color] duration-150 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[.97] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 disabled:active:scale-100 aria-disabled:cursor-default aria-disabled:hover:translate-y-0 aria-disabled:active:scale-100'
type ButtonSize = 'sm' | 'md' | 'lg'
/** `danger-solid` is for the last step of a delete (the confirm button); `danger` is the quiet red everywhere else. */
type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'danger-solid'

const buttonSizes: Record<ButtonSize, string> = { sm: 'h-7 px-2.5 text-sm', md: 'h-8 px-3.5', lg: 'h-10 px-4' }
/** The same three heights as a square, for a button with an icon only (no padding to fight with). */
const squareSizes: Record<ButtonSize, string> = { sm: 'size-7 text-sm', md: 'size-8', lg: 'size-10' }
const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'overflow-hidden bg-primary text-on-primary shadow-[0_1px_2px_rgba(0,0,0,.25),inset_0_1px_0_rgba(255,255,255,.16)] hover:bg-primary-hover hover:shadow-[0_8px_16px_-8px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.2)] active:bg-primary-active active:shadow-[0_1px_2px_rgba(0,0,0,.25)] before:pointer-events-none before:absolute before:inset-y-0 before:-left-1/2 before:w-1/3 before:-translate-x-full before:skew-x-[-20deg] before:bg-on-fixed/20 before:transition-transform before:duration-700 hover:before:translate-x-[520%] motion-reduce:before:hidden',
  accent: 'bg-accent-soft text-accent-ink ring-1 ring-accent/20 hover:bg-accent-soft-hover hover:shadow-card active:bg-accent-soft-active active:shadow-none',
  secondary: 'bg-field-bg text-ink shadow-pill ring-1 ring-ink/10 hover:shadow-card hover:ring-ink/20 active:shadow-none',
  ghost: 'text-ink-2 ring-1 ring-transparent hover:bg-ink/5 hover:text-ink hover:ring-ink/10 active:bg-ink/10',
  danger: 'bg-bad-soft text-bad ring-1 ring-bad/20 hover:bg-bad-soft-hover hover:shadow-card active:bg-bad-soft-active active:shadow-none',
  'danger-solid': 'overflow-hidden bg-bad-solid text-on-bad-solid shadow-[0_1px_2px_rgba(0,0,0,.25),inset_0_1px_0_rgba(255,255,255,.16)] hover:bg-bad-solid-hover hover:shadow-[0_8px_16px_-8px_rgba(160,20,20,.55)] active:shadow-[0_1px_2px_rgba(0,0,0,.25)] before:pointer-events-none before:absolute before:inset-y-0 before:-left-1/2 before:w-1/3 before:-translate-x-full before:skew-x-[-20deg] before:bg-on-fixed/20 before:transition-transform before:duration-700 hover:before:translate-x-[520%] motion-reduce:before:hidden',
}

interface ButtonStyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
}

/** The spinner shows only after an action has taken 200ms, and stays at least 400ms, so quick actions never flash. */
const SPINNER_DELAY_MS = 200
const SPINNER_MIN_MS = 400
const DONE_MS = 1600

/** True once `loading` has lasted `delay` ms, and for at least `min` ms after that, so short waits show nothing. */
function useSpinnerGate(loading: boolean, delay = SPINNER_DELAY_MS, min = SPINNER_MIN_MS): boolean {
  const [show, setShow] = useState(false)
  const shownAt = useRef(0)
  useEffect(() => {
    if (loading) {
      const t = window.setTimeout(() => { shownAt.current = Date.now(); setShow(true) }, delay)
      return () => window.clearTimeout(t)
    }
    if (shownAt.current) {
      const left = Math.max(0, min - (Date.now() - shownAt.current))
      const t = window.setTimeout(() => { shownAt.current = 0; setShow(false) }, left)
      return () => window.clearTimeout(t)
    }
  }, [loading, delay, min])
  return show
}

/** True for a moment after `done` turns true (a save went through). */
function useDoneFlash(done: boolean): boolean {
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (!done) return
    const on = window.setTimeout(() => setFlash(true), 0)
    const off = window.setTimeout(() => setFlash(false), DONE_MS)
    return () => { window.clearTimeout(on); window.clearTimeout(off) }
  }, [done])
  return flash
}

interface ButtonProps extends ButtonStyleProps, ButtonHTMLAttributes<HTMLButtonElement> {
  /** An action is running. The button stays focusable but ignores clicks, shows a spinner after 200ms and keeps its width. */
  loading?: boolean
  /** Read out to screen readers while loading. */
  loadingLabel?: string
  /** Turns true when the action succeeded: the button shows a green check for about 1.6 seconds. */
  done?: boolean
  /** A square button for an icon only. Use IconButton, which also names it. */
  square?: boolean
  /** An icon before the label, sized to the button: 14px on `sm`, 16px otherwise. */
  icon?: LucideIcon
  /** An icon after the label, such as an arrow to the next step. */
  iconEnd?: LucideIcon
}

/** The icon size that goes with each button size. */
const buttonIcon = (size: ButtonSize) => (size === 'sm' ? 'size-3.5' : 'size-4')

/** The label of a button with its icons. */
function withIcons(size: ButtonSize, Start: LucideIcon | undefined, End: LucideIcon | undefined, children: ReactNode) {
  if (!Start && !End) return children
  return <>{Start && <Start className={buttonIcon(size)} aria-hidden />}{children}{End && <End className={buttonIcon(size)} aria-hidden />}</>
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  type = 'button',
  loading = false,
  loadingLabel = 'Working',
  done = false,
  square = false,
  icon,
  iconEnd,
  onClick,
  ...props
}: ButtonProps) {
  const spinner = useSpinnerGate(loading)
  const flash = useDoneFlash(done) && !loading
  const covered = spinner || flash
  return (
    <button
      type={type}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={(e) => { if (loading) e.preventDefault(); else onClick?.(e) }}
      className={cx(buttonBase, (square ? squareSizes : buttonSizes)[size], flash ? 'bg-ok text-on-accent' : buttonVariants[variant], className)}
      {...props}
    >
      <span className={cx('contents', covered && 'invisible')}>{withIcons(size, icon, iconEnd, children)}</span>
      {spinner && <span className="absolute size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {flash && <Check className="check-draw absolute size-4" strokeWidth={2.2} aria-hidden />}
      <span role="status" className="sr-only">{spinner ? loadingLabel : flash ? 'Done' : ''}</span>
    </button>
  )
}

/** A square button with an icon only. `label` is its name for screen readers and its tooltip. `icon` is sized as on `Button`. */
export function IconButton({ label, variant = 'ghost', size = 'md', icon: Glyph, className, children, ...props }: Omit<ButtonProps, 'aria-label' | 'iconEnd'> & { label: string }) {
  return (
    <Button square variant={variant} size={size} className={className} aria-label={label} title={label} {...props}>
      {Glyph && <Glyph className={buttonIcon(size)} aria-hidden />}
      {children}
    </Button>
  )
}

/** A link inside a sentence: underlined so color is not the only cue. */
const textLinkClass = 'rounded-chip text-accent underline decoration-accent/35 decoration-1 underline-offset-[3px] transition-colors hover:text-accent-strong hover:decoration-current'

export function TextLink({ className, ...props }: LinkProps) {
  return <Link className={cx(textLinkClass, className)} {...props} />
}

export function TextAnchor({ className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={cx(textLinkClass, className)} {...props} />
}

/** A standalone link to another page, with an arrow that nudges on hover ("Open the report"). */
export function ArrowLink({ children, className, ...props }: LinkProps) {
  return (
    <Link className={cx('arrow-link inline-flex items-center gap-1 rounded-chip font-medium text-accent no-underline transition-colors hover:text-accent-strong', className)} {...props}>
      {children}
      <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  )
}

/** The icons a link styled as a button can have, as on `Button`. */
interface ButtonIconProps {
  icon?: LucideIcon
  iconEnd?: LucideIcon
}

/** Router link styled as a button. */
export function ButtonLink({ variant = 'secondary', size = 'md', square = false, icon, iconEnd, className, children, ...props }: ButtonStyleProps & ButtonIconProps & { square?: boolean } & LinkProps) {
  return (
    <Link className={cx(buttonBase, (square ? squareSizes : buttonSizes)[size], buttonVariants[variant], 'no-underline', className)} {...props}>
      {withIcons(size, icon, iconEnd, children)}
    </Link>
  )
}

/** Plain link styled as a button, for file downloads from the API (not a router route). */
export function ButtonAnchor({ variant = 'secondary', size = 'md', icon, iconEnd, className, children, ...props }: ButtonStyleProps & ButtonIconProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={cx(buttonBase, buttonSizes[size], buttonVariants[variant], 'no-underline', className)} {...props}>
      {withIcons(size, icon, iconEnd, children)}
    </a>
  )
}

/** An entry of a MenuButton: an action, a router link, a file download, or a heading that starts a group. */
export type MenuItem =
  /** `checked` makes it one choice of a set (a radio item); the chosen one shows a check. */
  | { label: string; icon?: LucideIcon; onSelect: () => void; checked?: boolean }
  | { label: string; icon?: LucideIcon; to: string }
  | { label: string; icon?: LucideIcon; href: string; download: true }
  | { heading: string }

const menuItemClass = 'flex h-8 w-full cursor-pointer items-center gap-2.5 px-3 text-left text-sm text-ink-2 no-underline hover:bg-line-soft hover:text-ink'

/**
 * A button that opens a menu of actions, drawn over the page so that a card that clips its content does not cut it.
 * The menu opens below the button, or above it when there is no room below, and follows the button when the page
 * scrolls. Keyboard: opening focuses the first item; Up, Down, Home and End move between items; Escape and Tab close
 * the menu and return focus to the button. A choice or a click outside closes it.
 */
export function MenuButton({ label, icon: Icon, items, size = 'md', variant = 'secondary', iconOnly = false }: ButtonStyleProps & { label: string; icon?: LucideIcon; items: readonly MenuItem[]; iconOnly?: boolean }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<{ top: number; right: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const menuPresence = usePresence(open)

  // Below the button, or above it when the menu does not fit below and fits above
  const place = useCallback(() => {
    const r = button.current?.getBoundingClientRect()
    if (!r) return
    const height = list.current?.offsetHeight ?? 0
    const below = r.bottom + 4
    const above = r.top - 4 - height
    setAt({ top: below + height > window.innerHeight - 8 && above >= 8 ? above : below, right: window.innerWidth - r.right })
  }, [])

  const close = (focusButton: boolean) => {
    setOpen(false)
    if (focusButton) button.current?.focus()
  }
  const placed = at !== null

  const menuItems = () => Array.from(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]') ?? [])

  // The menu is drawn hidden first, measured, then placed; its first item takes the focus once it is visible
  useLayoutEffect(() => {
    if (open) place()
    else setAt(null)
  }, [open, place])

  useEffect(() => {
    if (open && placed) menuItems()[0]?.focus()
  }, [open, placed])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (!ref.current?.contains(target) && !list.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const all = menuItems()
    const i = all.indexOf(document.activeElement as HTMLElement)
    const go = (n: number) => {
      e.preventDefault()
      all[(n + all.length) % all.length]?.focus()
    }
    if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(all.length - 1)
    else if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault()
      close(true)
    }
  }

  return (
    <div ref={ref} className="relative flex-none">
      <button
        ref={button}
        type="button"
        className={iconOnly
          ? cx('grid size-8 cursor-pointer place-items-center rounded-control text-subtle transition-colors hover:bg-line-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40', open && 'bg-line-soft text-ink')
          : cx(buttonBase, buttonSizes[size], buttonVariants[variant])}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
      >
        {iconOnly ? Icon && <Icon className="size-4" aria-hidden /> : <>{Icon && <Icon className="size-4" />}{label}<ChevronDown className={cx('size-3.5 text-subtle transition-transform', open && 'rotate-180')} aria-hidden /></>}
      </button>
      {menuPresence.mounted && createPortal(
        <div
          ref={list}
          id={id}
          data-closing={menuPresence.closing || undefined}
          role="menu"
          aria-label={label}
          onKeyDown={onKeyDown}
          style={at ? { top: at.top, right: at.right } : { visibility: 'hidden' }}
          className={cx("menu-in fixed z-50 overflow-hidden rounded-control border border-line bg-surface py-1 shadow-menu", iconOnly ? "w-44" : "w-56")}
        >
          {items.map((item, i) => {
            if ('heading' in item) {
              return <div key={i} role="presentation" className={cx('px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-subtle', i > 0 && 'mt-1 border-t border-line')}>{item.heading}</div>
            }
            const icon = item.icon && <item.icon className="size-4 text-subtle" strokeWidth={1.9} aria-hidden />
            const itemClass = cx(menuItemClass, 'focus:bg-line-soft focus:text-ink focus:outline-none')
            if ('onSelect' in item) {
              const radio = item.checked !== undefined
              return <button key={i} type="button" role={radio ? 'menuitemradio' : 'menuitem'} aria-checked={radio ? item.checked : undefined} tabIndex={-1} className={itemClass} onClick={() => { close(false); item.onSelect() }}>{icon}{item.label}{item.checked && <Check className="ml-auto size-4 text-accent" aria-hidden />}</button>
            }
            if ('to' in item) {
              return <Link key={i} to={item.to} role="menuitem" tabIndex={-1} className={itemClass} onClick={() => close(false)}>{icon}{item.label}</Link>
            }
            return <a key={i} href={item.href} download role="menuitem" tabIndex={-1} className={itemClass} onClick={() => close(true)}>{icon}{item.label}</a>
          })}
        </div>,
        document.body,
      )}
    </div>
  )
}

// Full width unless the caller sets a width
const width = (className: string | undefined): string => (/(^|\s)w-/.test(className || '') ? '' : 'w-full')

const control =
  'rounded-control border border-transparent bg-ink/[0.045] outline-none transition-[background-color,box-shadow,border-color] duration-150 placeholder:text-subtle hover:bg-ink/[0.07] focus:border-accent focus:bg-field-bg focus:ring-3 focus:ring-accent/15 disabled:bg-panel disabled:hover:bg-panel'

export function Input({ className, onWheel, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  // A number field under the mouse wheel would change its value while the page scrolls: let the wheel scroll the page
  const wheel = props.type === 'number'
    ? (e: WheelEvent<HTMLInputElement>) => { onWheel?.(e); if (document.activeElement === e.currentTarget) e.currentTarget.blur() }
    : onWheel
  return <input className={cx('h-8 px-3', width(className), control, className)} onWheel={wheel} {...props} />
}

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  /** What the field says while it is empty ("Search"), when it searches one thing; `searches` is for several. */
  placeholder?: string
  /** What the field searches, one word each ("people", "roles", "teams"). While empty it reads "Search people" with the word changing to the next one every few seconds; focused, it lists them all. */
  searches?: readonly string[]
  /** The accessible name; "Search people, roles and teams" or the placeholder when absent. */
  label?: string
  /** The matches while there is text, shown as "2 of 9". */
  count?: { shown: number; total: number }
  /** The side the field grows toward when it is used: right for a field at the left of a row, left for one at its right. */
  grow?: 'left' | 'right'
  /** The width at rest (a w-* class; 11rem without one). Used, it grows to at least 18rem (22rem with several searches); on a phone it is the full width. */
  className?: string
  /** "/" focuses the field from anywhere on the page (not while typing in another field). */
  shortcut?: boolean
}

/** How long a word of the search field stays before the next one comes. */
const CYCLE_MS = 2600

/** A word that is replaced by the next: the old word leaves upward while the new one rises in. */
function CycleWord({ word }: { word: string }) {
  const last = useRef(word)
  const [leaving, setLeaving] = useState<string | null>(null)
  useLayoutEffect(() => {
    if (last.current === word) return
    const old = last.current
    last.current = word
    setLeaving(old)
    const t = window.setTimeout(() => setLeaving(null), 270)
    return () => window.clearTimeout(t)
  }, [word])
  return (
    <span className="inline-grid overflow-hidden align-bottom">
      <span key={word} className="cycle-in col-start-1 row-start-1">{word}</span>
      {leaving !== null && <span key={`out-${leaving}`} className="cycle-out col-start-1 row-start-1" aria-hidden>{leaving}</span>}
    </span>
  )
}

/**
 * The search field of a list: a pill that opens up while it is used. A magnifier, the text, and on the right a "/" hint
 * while it is empty, or the number of matches and a clear button once there is text. While it is empty it says what it
 * searches ("Search people", then "Search roles", ...); focused, it lists everything. "/" focuses it, Enter leaves it
 * with the text kept, Escape clears it and a second Escape leaves it. The field is laid over its neighbors as it grows, so nothing in the row moves.
 */
export function SearchInput({ value, onChange, placeholder = 'Search', searches, label, count, grow = 'right', className, shortcut = true }: SearchInputProps) {
  const ref = useRef<HTMLInputElement>(null)
  const reduced = useReducedMotion()
  const [focused, setFocused] = useState(false)
  const [tick, setTick] = useState(0)
  const [hovered, setHovered] = useState(false)
  const several = !!searches && searches.length > 1
  const used = value !== ''
  useEffect(() => {
    if (!shortcut) return
    const on = (e: globalThis.KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !t?.closest('input, textarea, select, [contenteditable], [role="dialog"]')) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    document.addEventListener('keydown', on)
    return () => document.removeEventListener('keydown', on)
  }, [shortcut])
  // The word changes only while the field is idle and empty (and not under the pointer, so it can be read), and never with reduced motion
  useEffect(() => {
    if (!several || reduced || used || focused || hovered) return
    const t = window.setInterval(() => setTick((n) => n + 1), CYCLE_MS)
    return () => window.clearInterval(t)
  }, [several, reduced, used, focused, hovered])
  const list = searches && searches.length > 0 ? searches : null
  const name = label ?? (list ? `Search ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]}` : placeholder)
  const wide = several && searches!.length > 3 ? 'focus-within:w-[max(100%,22rem)]' : 'focus-within:w-[max(100%,18rem)]'
  const wideUsed = several && searches!.length > 3 ? 'w-[max(100%,22rem)]' : 'w-[max(100%,18rem)]'
  return (
    <div role="search" className={cx('relative h-8 flex-none max-sm:h-11 max-sm:w-full', /(^|\s)w-/.test(className ?? '') ? '' : 'w-44', className)}>
      <label
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cx(
          'group absolute top-0 flex h-full items-center rounded-pill border transition-[width,background-color,border-color,box-shadow] duration-[280ms] ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none',
          grow === 'left' ? 'right-0' : 'left-0',
          'focus-within:z-10 focus-within:border-accent focus-within:bg-field-bg focus-within:ring-3 focus-within:ring-accent/15 max-sm:focus-within:w-full',
          wide,
          used ? `z-10 border-field bg-field-bg max-sm:w-full ${wideUsed}` : 'w-full border-transparent bg-ink/[0.045] hover:bg-ink/[0.07]',
        )}
      >
        <Search className="ml-3 size-4 flex-none text-subtle transition-[color,transform] duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-hover:-rotate-12 group-hover:scale-110 group-focus-within:scale-110 group-focus-within:rotate-0 group-focus-within:text-accent motion-reduce:transition-none" aria-hidden />
        <span className="relative h-full min-w-0 flex-1">
          <input
            ref={ref}
            data-shortcut="search"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                ref.current?.blur()
                return
              }
              if (e.key !== 'Escape') return
              if (value) {
                e.preventDefault()
                e.stopPropagation()
                onChange('')
              } else {
                ref.current?.blur()
              }
            }}
            placeholder={list ? undefined : placeholder}
            aria-label={name}
            autoComplete="off"
            spellCheck={false}
            className="h-full w-full min-w-0 bg-transparent px-2 text-sm outline-none placeholder:text-subtle"
          />
          {list && !used && (
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-2 right-1 flex items-center overflow-hidden whitespace-nowrap text-sm text-subtle">
              {focused || reduced || !several ? <span className="truncate">Search {list.join(', ')}</span> : <span className="flex min-w-0 gap-1">Search <CycleWord word={list[tick % list.length]!} /></span>}
            </span>
          )}
        </span>
        {used ? (
          <>
            {count && (
              <span key={count.shown === 0 ? 'none' : 'some'} className={cx('mr-1 flex-none rounded-pill px-2 py-px text-xs font-medium tabular-nums', count.shown === 0 ? 'shake bg-warn-soft text-warn' : 'pop-in bg-accent-soft text-accent-ink')} aria-live="polite">
                <span key={count.shown} className="cycle-in inline-block">{count.shown}</span> of {count.total}
              </span>
            )}
            <button type="button" aria-label="Clear search" onClick={() => { onChange(''); ref.current?.focus() }} className="group/clr pop-in mr-1 grid size-6 flex-none cursor-pointer place-items-center rounded-pill text-subtle transition-[background-color,color,transform] hover:bg-ink/10 hover:text-ink active:scale-90 max-sm:size-8">
              <X className="size-3.5 transition-transform duration-200 group-hover/clr:rotate-90 motion-reduce:transition-none" aria-hidden />
            </button>
          </>
        ) : shortcut ? (
          <kbd className="mr-2 flex-none rounded-chip bg-field-bg px-1.5 py-px font-mono text-xs text-subtle shadow-pill transition-transform duration-200 group-hover:-translate-y-px group-hover:scale-105 group-focus-within:hidden max-sm:hidden motion-reduce:transition-none" aria-hidden>/</kbd>
        ) : null}
      </label>
    </div>
  )
}

/** One choice of a Select, read from its `<option>` children. */
interface SelectOption {
  value: string
  label: string
  disabled: boolean
  /** Marked with `data-placeholder`: shown muted. */
  placeholder: boolean
  /** `data-hint`: a second, muted text on the right (an ID or a code); searched too. */
  hint?: string
  group?: string
  /** `data-person`: the option is a person, shown with their avatar; the value of the attribute is the photo URL ('' for none). */
  person?: { src: string | null }
  /** `title`: the text shown on hover, in place of the label. */
  title?: string
}

const textOf = (node: ReactNode): string => {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

/** Reads `<option>` and `<optgroup>` children, also inside fragments, arrays and components that return them. */
function readOptions(children: ReactNode, group?: string): SelectOption[] {
  const out: SelectOption[] = []
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return
    const el = child as ReactElement<Record<string, unknown>>
    const props = el.props
    if (el.type === 'option') {
      const label = textOf(props.children as ReactNode)
      const hint = props['data-hint'] === undefined ? undefined : String(props['data-hint'])
      const person = props['data-person'] === undefined ? undefined : { src: props['data-person'] ? String(props['data-person']) : null }
      const title = props.title === undefined ? undefined : String(props.title)
      out.push({ value: props.value === undefined ? label : String(props.value), label, disabled: !!props.disabled, placeholder: !!props['data-placeholder'], hint, group, person, title })
    } else if (el.type === 'optgroup') {
      out.push(...readOptions(props.children as ReactNode, String(props.label ?? '')))
    } else if (typeof el.type === 'function') {
      out.push(...readOptions((el.type as (p: unknown) => ReactNode)(props), group))
    } else {
      out.push(...readOptions(props.children as ReactNode, group))
    }
  })
  return out
}

/** An option marked `data-placeholder` stands for "nothing chosen yet" ("Select designation", "No team"): shown muted. */
const isPlaceholder = (o: SelectOption): boolean => o.placeholder

const LIST_MAX_HEIGHT = 300
const LIST_GAP = 4
/** Lists longer than this get a search box. */
const SEARCH_FROM = 8

type ListPosition = Pick<CSSProperties, 'left' | 'top' | 'bottom' | 'width' | 'maxHeight'>

/**
 * Dropdown with the same props as a native `<select>` (`value`, `onChange`, `<option>` children), drawn in the app's
 * style instead of the browser's. The list is rendered on document.body so cards and dialogs do not clip it. Long
 * lists get a search box (`searchable` shows it whatever the length); Enter or Space opens the list, and in it the arrow
 * keys, Enter, Escape and typing a letter work as in a native select. Down and Up do not open a closed list.
 *
 * Beyond a native select: `placeholder` is shown while no option matches the value; an option's `data-hint` is a
 * muted second text (an ID or a code); `allowCustom` always shows the search box and offers what was typed as a value
 * of its own ("Use …"), for values the list does not have. A value that is not an option is then shown as it is.
 */
interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  placeholder?: string
  /** Label of the choice that takes the typed text as the value, for example (q) => `Use field ID “${q}”`. */
  allowCustom?: (typed: string) => string
  /** Shows the search box whatever the number of options. */
  searchable?: boolean
  /** Opens the list when the control appears, for a control shown only while a value is edited. */
  autoOpen?: boolean
  /** Called when the list closes: after a choice, Escape, Tab or a click outside. */
  onClose?: () => void
}

/** Puts the caret after the text, for a search box that opens with a letter already typed in it. */
export const caretAtEnd = (e: FocusEvent<HTMLInputElement>) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)

export function Select({ className, children, value, onChange, disabled, onKeyDown, placeholder, allowCustom, searchable: alwaysSearchable, autoOpen, onClose, 'aria-label': ariaLabel, ...rest }: SelectProps) {
  // Other attributes (data-*, aria-invalid, title, id) go on the button, so code that finds or marks the control still works
  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>
  const options = readOptions(children)
  const current = value === undefined || value === null ? '' : String(value)
  const selected = options.find((o) => o.value === current)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(-1)
  const [pos, setPos] = useState<ListPosition | null>(null)
  // The highlight is one bar that slides to the option under the pointer or the arrow keys; it is placed without a slide the first time
  const [bar, setBar] = useState<{ top: number; height: number; slide: boolean } | null>(null)
  const typeAhead = useRef({ text: '', at: 0 })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const optionsRef = useRef<HTMLDivElement>(null)
  const listPresence = usePresence(open)
  const listId = useId()
  const searchable = (alwaysSearchable ?? options.length > SEARCH_FROM) || !!allowCustom
  // Options with a hint (an ID) or a long name need more room than the button has; the list grows to fit them
  const wideList = options.some((o) => o.hint || o.label.length > 24)
  const typed = q.trim()
  const matches = q ? options.filter((o) => `${o.label} ${o.hint ?? ''} ${o.group ?? ''}`.toLowerCase().includes(q.toLowerCase())) : options
  // The typed text as a choice of its own, unless an option already has exactly that value or label
  const custom: SelectOption | null = allowCustom && typed && !options.some((o) => o.value === typed || o.label.toLowerCase() === typed.toLowerCase())
    ? { value: typed, label: allowCustom(typed), disabled: false, placeholder: false }
    : null
  const shown = custom ? [...matches, custom] : matches

  const place = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - LIST_GAP
    const above = r.top - LIST_GAP
    const up = below < Math.min(LIST_MAX_HEIGHT, 200) && above > below
    const maxHeight = Math.max(140, Math.min(LIST_MAX_HEIGHT, (up ? above : below) - 8))
    const w = Math.min(Math.max(r.width, wideList ? 320 : 180), window.innerWidth - 16)
    const left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8)
    setPos(up ? { left, width: w, bottom: window.innerHeight - r.top + LIST_GAP, maxHeight } : { left, width: w, top: r.bottom + LIST_GAP, maxHeight })
  }, [wideList])

  const openList = (text = '') => {
    if (disabled) return
    setQ(text)
    setActive(text ? 0 : Math.max(0, options.findIndex((o) => o.value === current)))
    setOpen(true)
  }
  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
    onClose?.()
  }
  const choose = (o: SelectOption) => {
    if (o.disabled) return
    if (o.value !== current) onChange?.({ target: { value: o.value }, currentTarget: { value: o.value } } as unknown as ChangeEvent<HTMLSelectElement>)
    close()
  }

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!autoOpen) return
    buttonRef.current?.focus()
    openList()
    // Only when the control appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!open) return
    const outside = (e: MouseEvent) => {
      const t = e.target as Node
      if (buttonRef.current?.contains(t) || listRef.current?.contains(t)) return
      close(false)
    }
    document.addEventListener('mousedown', outside)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', outside)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  // Keep the highlighted option in view
  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  // The highlight bar follows the active option
  useLayoutEffect(() => {
    if (!open) {
      setBar(null)
      return
    }
    const el = optionsRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    if (!el) {
      setBar(null)
      return
    }
    setBar((b) => ({ top: el.offsetTop, height: el.offsetHeight, slide: b !== null }))
  }, [open, active, q, listPresence.mounted, pos])

  const step = (from: number, dir: 1 | -1): number => {
    for (let i = from + dir; i >= 0 && i < shown.length; i += dir) if (!shown[i]!.disabled) return i
    return from
  }

  const onKey = (e: ReactKeyboardEvent) => {
    if (!open) {
      onKeyDown?.(e as unknown as ReactKeyboardEvent<HTMLSelectElement>)
      if (e.defaultPrevented) return
      // Down and Up leave a closed list alone, so they can move on to the next control (in a panel)
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openList()
      } else if (searchable && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // A list with a search box opens on the first letter typed, with that letter in the box
        e.preventDefault()
        openList(e.key)
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Typing a letter on the closed control picks the next option starting with it, as a native select does
        const start = options.findIndex((o) => o.value === current)
        const next = [...options.slice(start + 1), ...options.slice(0, start + 1)].find((o) => !o.disabled && o.label.toLowerCase().startsWith(e.key.toLowerCase()))
        if (next && next.value !== current) onChange?.({ target: { value: next.value }, currentTarget: { value: next.value } } as unknown as ChangeEvent<HTMLSelectElement>)
      }
      return
    }
    if (e.key === 'Escape') {
      // Closes only the list, not a dialog around it
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => step(a, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => step(a, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const o = shown[active]
      if (o) choose(o)
    } else if (!searchable && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault()
      setActive(e.key === 'Home' ? step(-1, 1) : step(shown.length, -1))
    } else if (!searchable && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Typing in the open list jumps to the option that starts with what was typed (a pause starts over), as a native select does
      const t = typeAhead.current
      const now = Date.now()
      t.text = (now - t.at < 600 ? t.text : '') + e.key.toLowerCase()
      t.at = now
      const i = shown.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(t.text))
      if (i >= 0) {
        e.preventDefault()
        setActive(i)
      }
    } else if (e.key === 'Tab') {
      // Back to the button first, so Tab moves on to the next field instead of leaving the page
      close()
    }
  }

  return (
    <>
      <button
        {...buttonProps}
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        title={buttonProps.title ?? (selected?.hint ? `${selected.label} (${selected.hint})` : undefined)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onKey}
        className={cx(
          'group/field flex h-8 cursor-pointer items-center gap-2 py-0 pl-3 pr-1 text-left font-normal text-ink transition-[box-shadow,border-color,transform] duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:text-subtle disabled:active:scale-100 motion-reduce:transition-none',
          width(className),
          control,
          open && 'border-accent bg-field-bg ring-3 ring-accent/15 hover:bg-field-bg',
          'aria-[invalid=true]:border-bad',
          className,
        )}
      >
        {/* A value the list does not have (typed with allowCustom) is shown as it is */}
        {selected?.person && <Avatar name={selected.label} src={selected.person.src} size={20} />}
        <span className={cx('min-w-0 flex-1 truncate', (selected ? isPlaceholder(selected) : !(allowCustom && current)) ? 'text-subtle' : 'font-medium')}>
          {selected?.label ?? (allowCustom && current ? current : placeholder ?? 'Select')}
        </span>
        {/* A short hint (a short code) fits next to the label; a long one (a field ID) is in the list and the tooltip */}
        {selected?.hint && selected.hint.length <= 10 && <span className="flex-none rounded-chip bg-field-bg px-1.5 py-px font-mono text-xs text-subtle shadow-pill">{selected.hint}</span>}
        <span className={cx('grid size-6 flex-none place-items-center rounded-control transition-colors duration-150 motion-reduce:transition-none', open ? 'bg-accent-soft text-accent-ink' : 'bg-field-bg text-subtle shadow-pill group-hover/field:text-ink-2')}>
          <ChevronDown className={cx('size-4 transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-180')} aria-hidden />
        </span>
      </button>
      {listPresence.mounted && pos && createPortal(
        <div
          ref={listRef}
          data-closing={listPresence.closing || undefined}
          className="list-in fixed z-[60] flex flex-col overflow-hidden rounded-float bg-surface text-sm font-normal text-ink shadow-menu ring-1 ring-ink/10"
          style={{ ...pos, transformOrigin: pos.bottom !== undefined ? 'bottom left' : 'top left', '--pop-dy': pos.bottom !== undefined ? '4px' : '-4px' } as CSSProperties}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={onKey}
        >
          {searchable && (
            <label className="mx-1 mt-1 flex flex-none items-center gap-2 rounded-control bg-panel px-2.5">
              <Search className="size-4 text-subtle" aria-hidden />
              <input
                autoFocus
                value={q}
                onFocus={caretAtEnd}
                onChange={(e) => {
                  setQ(e.target.value)
                  setActive(0)
                }}
                placeholder={allowCustom ? 'Search or type a value' : 'Search'}
                aria-label="Search options"
                className="h-8 min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle"
              />
            </label>
          )}
          <div ref={optionsRef} id={listId} role="listbox" aria-label={ariaLabel} aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined} className="relative min-h-0 flex-1 overflow-y-auto p-1">
            {bar && !shown[active]?.disabled && (
              <span aria-hidden className={cx('pointer-events-none absolute inset-x-1 rounded-item bg-ink/6', bar.slide && 'transition-[top,height] duration-[120ms] ease-out motion-reduce:transition-none')} style={{ top: bar.top, height: bar.height }} />
            )}
            {shown.map((o, i) => {
              const header = o.group && o.group !== shown[i - 1]?.group
              return (
                <div key={`${o.group ?? ''}:${o.value}`}>
                  {header && <div className="truncate px-2.5 pb-1 pt-2.5 text-xs font-medium text-subtle">{o.group}</div>}
                  <div
                    id={`${listId}-${i}`}
                    role="option"
                    data-index={i}
                    aria-selected={o.value === current}
                    aria-disabled={o.disabled || undefined}
                    onMouseEnter={() => !o.disabled && setActive(i)}
                    onClick={() => choose(o)}
                    className={cx(
                      'relative flex min-h-10 items-center gap-2.5 rounded-item px-2.5 py-1.5 transition-colors duration-100 max-sm:min-h-11',
                      o.disabled ? 'cursor-not-allowed text-faint' : 'cursor-pointer',
                      o.value === current && !isPlaceholder(o) && 'font-medium',
                    )}
                  >
                    {/* The chosen option has a filled mark with a check that draws in; the others have an empty ring */}
                    <span className={cx('grid size-4 flex-none place-items-center rounded-full border transition-colors duration-150', o.value === current && !isPlaceholder(o) ? 'border-accent bg-accent text-on-accent' : 'border-line-strong')}>
                      {o.value === current && !isPlaceholder(o) && <Check className="check-draw size-3" strokeWidth={3} aria-hidden />}
                    </span>
                    {o.person && <Avatar name={o.label} src={o.person.src} size={20} />}
                    <span className={cx('min-w-0 flex-1 truncate', isPlaceholder(o) && 'text-subtle', o === custom && 'text-accent-ink')} title={o.title ?? o.label}>{o.label || ' '}</span>
                    {o.hint && <span className="max-w-[45%] flex-none truncate rounded-chip bg-ink/5 px-1.5 py-px font-mono text-xs text-subtle">{o.hint}</span>}
                  </div>
                </div>
              )
            })}
            {shown.length === 0 && <div className="px-3 py-4 text-center text-sm text-subtle">{allowCustom ? 'Type a value to use it' : 'No matches'}</div>}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>
  /** Grows with its text, from `rows` lines up to `maxRows`, then scrolls. */
  autosize?: boolean
  /** The most lines an autosized field grows to. */
  maxRows?: number
}

export function Textarea({ className, ref, autosize = false, maxRows = 8, rows, onInput, ...props }: TextareaProps) {
  const own = useRef<HTMLTextAreaElement | null>(null)
  const minRows = rows ?? (autosize ? 1 : undefined)
  // Fits after every render, so a value set from outside (cleared after sending) resizes too
  useLayoutEffect(() => {
    if (autosize && own.current) fitHeight(own.current, minRows ?? 1, maxRows)
  })
  return (
    <textarea
      ref={(el) => {
        own.current = el
        if (typeof ref === 'function') ref(el)
        else if (ref) ref.current = el
      }}
      rows={minRows}
      onInput={(e) => {
        if (autosize) fitHeight(e.currentTarget, minRows ?? 1, maxRows)
        onInput?.(e)
      }}
      className={cx('px-3 py-2', width(className), control, autosize && 'resize-none', className)}
      {...props}
    />
  )
}

/** Form field: label, control, then either the error (red, says how to fix it) or a hint. */
interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  optional?: boolean
  children: ReactNode
  className?: string
}

export function Field({ label, hint, error, optional, children, className }: FieldProps) {
  return (
    <label className={cx('flex flex-col gap-1.5 text-sm font-medium text-ink-2', className)}>
      <span>{label}{optional && <span className="ml-1 font-normal text-faint">(optional)</span>}</span>
      {children}
      {error ? (
        <span role="alert" className="text-xs font-normal text-bad">{error}</span>
      ) : (
        hint && <span className="text-xs font-normal text-subtle">{hint}</span>
      )}
    </label>
  )
}

/**
 * White raised panel. With `title` it gets a header row; `actions` sit on its right. `divided` makes each child of the
 * body a section, with rules between them that run from edge to edge. `footer` holds buttons for the whole card on a band
 * along the bottom. `variant="outline"` is the flat form for a card inside a card or a panel.
 * Loading: `loading` is the first load (nothing to show yet): after 300ms the body becomes `skeleton` (gray blocks that
 * match the final layout, kept at least 400ms), before that it stays empty. `fetching` is a refresh with data on show:
 * after 1s a thin line runs along the top, the data stays. `error` replaces the body with the message and a retry.
 */
interface CardProps {
  title?: ReactNode
  note?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
  /** Space around the body, in steps of 4px as on `Stack`. Default 5 (20px). */
  padding?: StackGap
  /** Space at the top and bottom of the body, in place of `padding` there, such as 2 (8px) to sit the body close under the title. */
  paddingY?: StackGap
  /** Takes the free space of the flex row or column around it, such as the height of a frame. The body fills the card. */
  grow?: boolean
  bodyClassName?: string
  flush?: boolean
  /** Buttons or links for the whole card, on a `panel` band along the bottom, at the right. */
  footer?: ReactNode
  /** `raised` (default) lifts the card off the page with a shadow; `outline` draws a `line` edge instead, for a card inside a card or a panel. */
  variant?: 'raised' | 'outline'
  /** Each child of the body is a section of its own, with the body's padding, and a `line` rule runs edge to edge between sections. */
  divided?: boolean
  icon?: LucideIcon
  loading?: boolean
  skeleton?: ReactNode
  fetching?: boolean
  error?: ReactNode
  onRetry?: () => void
}

export function Card({ title, note, actions, footer, variant = 'raised', children, className, padding = 5, paddingY, grow = false, bodyClassName = boxLayout(paddingY === undefined ? { padding } : { paddingX: padding, paddingY }).className, flush, divided = false, icon: Icon, loading = false, skeleton, fetching = false, error, onRetry }: CardProps) {
  const skeletonOn = useSpinnerGate(loading, MOTION.skeletonDelay, MOTION.skeletonMin)
  const lineOn = useSpinnerGate(fetching && !loading, 1000, 0)
  const body = error ? (
    <ErrorState compact title={error} onRetry={onRetry} />
  ) : loading ? (
    skeletonOn ? (skeleton ?? <div className="flex flex-col gap-3" aria-hidden><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>) : null
  ) : children
  return (
    <section aria-busy={loading || undefined} className={cx('card-enter relative min-w-0 overflow-clip rounded-float bg-surface', grow && 'flex min-h-0 flex-1 flex-col', variant === 'outline' ? 'ring-1 ring-line' : 'shadow-card', className)}>
      {lineOn && <span className="card-fetching" aria-hidden />}
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-1.5 pt-4">
          <div className="flex min-w-0 items-center gap-2">
            {Icon && <Icon className="size-4 flex-none text-subtle" strokeWidth={1.9} aria-hidden />}
            <div className="flex min-w-0 flex-col">
              {title && <h2 className="text-base font-semibold">{title}</h2>}
              {note && <span className="text-xs text-subtle">{note}</span>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {divided && !error && !loading ? (
        <div className={cx('divide-y divide-line', grow && 'flex min-h-0 flex-1 flex-col')}>
          {Children.toArray(children).map((section, i) => <div key={isValidElement(section) && section.key != null ? section.key : i} className={flush ? undefined : bodyClassName}>{section}</div>)}
        </div>
      ) : (
        <div className={cx(flush && !error && !loading ? '' : bodyClassName, grow && 'flex min-h-0 flex-1 flex-col')}>{body}</div>
      )}
      {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-soft bg-panel px-5 py-3">{footer}</div>}
    </section>
  )
}

/**
 * Page title row. `count` shows next to the title; `description` is one line under it. `actions` (buttons such as
 * Export) stay on the right. `filters` (view tabs, month picker) sit on a row of their own on the left, with the
 * actions on the right of that row.
 */
interface PageHeaderProps {
  eyebrow?: ReactNode
  title: ReactNode
  count?: number | string | null
  description?: ReactNode
  filters?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}

export function PageHeader({ eyebrow, title, count, description, filters, actions, children }: PageHeaderProps) {
  const actionBar = actions && <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{actions}</div>
  return (
    <header className="fade-only flex flex-col gap-3">
      {eyebrow && <div className="text-sm text-subtle">{eyebrow}</div>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {count !== undefined && count !== null && (
              <span className="tabular rounded-chip bg-accent-soft px-2 py-0.5 text-sm font-medium text-accent-ink">{count}</span>
            )}
          </div>
          {description && <p className="text-sm text-subtle">{description}</p>}
        </div>
        {!filters && actionBar}
      </div>
      {filters && (
        <div className="page-scope-row flex flex-wrap items-center gap-2">
          {filters}
          {actionBar}
        </div>
      )}
      {children}
    </header>
  )
}

/** Section heading inside a page, with an optional link on the right. */
interface SectionHeadingProps {
  title: ReactNode
  /** The heading's id, for links to it and a list of the page's sections. */
  id?: string
  note?: ReactNode
  to?: string
  link?: ReactNode
}

export function SectionHeading({ title, note, to, link, id }: SectionHeadingProps) {
  return (
    <div className="fade-only flex flex-wrap items-end justify-between gap-2">
      <div className="flex flex-col">
        <h2 id={id} className={cx('text-lg font-semibold', id && 'scroll-mt-24')}>{title}</h2>
        {note && <span className="text-xs text-subtle">{note}</span>}
      </div>
      {to && (
        <ArrowLink to={to} className="text-sm">{link}</ArrowLink>
      )}
    </div>
  )
}

export type Tone = 'gray' | 'green' | 'red' | 'amber' | 'indigo'

/** The dot of a badge. The word beside it carries the meaning; the dot repeats it (the dark amber passes 3:1). */
const badgeDots: Record<Tone, string> = {
  gray: 'bg-icon',
  green: 'bg-ok',
  red: 'bg-bad',
  amber: 'bg-warn',
  indigo: 'bg-accent',
}

export type BadgeVariant = 'outline' | 'soft' | 'solid'

/** The fill, text and edge of a badge, by variant and tone. Text on every fill passes 4.5:1 in both themes. */
const badgeFills: Record<BadgeVariant, Record<Tone, string>> = {
  outline: {
    gray: 'bg-surface text-ink-2 ring-1 ring-inset ring-ink/14',
    green: 'bg-surface text-ink-2 ring-1 ring-inset ring-ink/14',
    red: 'bg-surface text-ink-2 ring-1 ring-inset ring-ink/14',
    amber: 'bg-surface text-ink-2 ring-1 ring-inset ring-ink/14',
    indigo: 'bg-surface text-ink-2 ring-1 ring-inset ring-ink/14',
  },
  soft: {
    gray: 'bg-tonal text-ink-2 ring-1 ring-inset ring-line',
    green: 'bg-ok-soft text-ok ring-1 ring-inset ring-ok-line',
    red: 'bg-bad-soft text-bad ring-1 ring-inset ring-bad-line',
    amber: 'bg-warn-soft text-warn ring-1 ring-inset ring-warn-line',
    indigo: 'bg-accent-soft text-accent-ink ring-1 ring-inset ring-info-line',
  },
  solid: {
    gray: 'bg-inverse text-on-inverse',
    green: 'bg-ok text-surface',
    red: 'bg-bad-solid text-on-bad-solid',
    amber: 'bg-warn text-surface',
    indigo: 'bg-accent text-on-accent',
  },
}

/** The icon color on an outline badge; on a soft or solid one the icon takes the text color. */
const badgeIcons: Record<Tone, string> = {
  gray: 'text-icon',
  green: 'text-ok',
  red: 'text-bad',
  amber: 'text-warn',
  indigo: 'text-accent',
}

export type BadgeSize = 'sm' | 'md' | 'lg'

const badgeSizes: Record<BadgeSize, { box: string; icon: string }> = {
  sm: { box: 'h-4 gap-1 px-1.5 text-xs', icon: 'size-2.5' },
  md: { box: 'h-5 gap-1.5 px-2 text-xs', icon: 'size-3' },
  lg: { box: 'h-6 gap-1.5 px-2.5 text-sm', icon: 'size-3.5' },
}

interface BadgeProps {
  /** The color: gray (default), green, red, amber or indigo. The words carry the meaning; the color repeats it. */
  tone?: Tone
  /** `outline`: a white pill with a thin edge and a dot of the tone (default). `soft`: a tinted fill. `solid`: a strong fill. */
  variant?: BadgeVariant
  /** `sm` (16px), `md` (20px, the default) or `lg` (24px, 13px text). */
  size?: BadgeSize
  /** `pill` (default) or `square`, with 4px corners, for a badge that sits in a table cell or beside a heading. */
  shape?: 'pill' | 'square'
  /** The dot before the text. On by default; `dot={false}` leaves the text alone. */
  dot?: boolean
  /** An icon before the text, in place of the dot. */
  icon?: LucideIcon
  children?: ReactNode
  className?: string
}

/**
 * The state of a thing (Paid, Overdue) or a role: a word or three in a small pill, with a dot or an icon of the tone.
 * Read-only. Three fills, three sizes and two shapes. The tone fades in 150ms.
 */
export function Badge({ tone = 'gray', variant = 'outline', size = 'md', shape = 'pill', dot = true, icon: Icon, children, className }: BadgeProps) {
  const s = badgeSizes[size]
  const outline = variant === 'outline'
  return (
    <span
      className={cx(
        'inline-flex flex-none items-center whitespace-nowrap font-medium transition-colors duration-150',
        shape === 'square' ? 'rounded-chip' : 'rounded-pill',
        s.box,
        badgeFills[variant][tone],
        className,
      )}
    >
      {Icon ? (
        <Icon className={cx(s.icon, 'flex-none', outline && badgeIcons[tone])} aria-hidden />
      ) : dot ? (
        <span className={cx('size-1.5 flex-none rounded-full transition-colors duration-150', outline ? badgeDots[tone] : 'bg-current')} aria-hidden />
      ) : null}
      {children}
    </span>
  )
}

/* ---------- Announcements for screen readers ---------- */

let announcer: ((message: string) => void) | null = null

/** Say something once, politely, to screen readers (the region is mounted at the start, in `LiveAnnouncer`). */
export function announce(message: string): void {
  announcer?.(message)
}

/** The one polite live region of the app. Mount it once, next to the toast container. */
export function LiveAnnouncer() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    let timer = 0
    announcer = (m) => {
      setMessage('')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMessage(m), 60)
    }
    return () => { announcer = null; window.clearTimeout(timer) }
  }, [])
  return <div className="sr-only" role="status" aria-live="polite">{message}</div>
}

export type ChipSize = 'sm' | 'md' | 'lg'

const chipSizes: Record<ChipSize, { box: string; icon: string; remove: string; x: string }> = {
  sm: { box: 'h-5 gap-1 px-2 text-xs', icon: 'size-3', remove: 'size-4', x: 'size-2.5' },
  md: { box: 'h-6 gap-1 px-2.5 text-xs', icon: 'size-3.5', remove: 'size-5', x: 'size-3' },
  lg: { box: 'h-8 gap-1.5 px-3 text-sm', icon: 'size-4', remove: 'size-6', x: 'size-3.5' },
}

interface ChipBase {
  children: ReactNode
  size?: ChipSize
  /** An icon before the text. */
  icon?: LucideIcon
  /** Something drawn before the text instead of an icon, such as a small `Avatar` or a color swatch. */
  leading?: ReactNode
  /** The name used in "Remove …" and in the announcement. Defaults to the text when the children are a string. */
  label?: string
  /** The pressed state of a toggle chip: it shows a check and the soft indigo fill. */
  selected?: boolean
  className?: string
}

/** A chip is always something to act on: it has a remove button (`onRemove`), is a toggle (`onClick`), or both. */
type ChipProps = ChipBase & (
  | { /** Shows a remove button. The chip fades and closes, then this runs. */ onRemove: () => void; /** Makes the chip a toggle button. */ onClick?: () => void }
  | { onRemove?: () => void; onClick: () => void }
)

/**
 * Something to act on in a pill: a filter that is on, which `onRemove` takes off, or a choice that `onClick` switches on
 * and off. A white pill with a thin edge; its only color is the selected state. For a state that is only shown, use
 * `Badge`; for a named record with its color, use `Tag`.
 * A removed chip fades and closes in 150ms, moves focus to the next chip (or the previous), says what was removed once,
 * and also goes on Delete or Backspace.
 */
export function Chip({ children, size = 'md', icon: Icon, leading, label, onRemove, onClick, selected, className }: ChipProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [out, setOut] = useState(false)
  const name = label ?? (typeof children === 'string' ? children : '')
  const s = chipSizes[size]
  const on = selected === true
  const remove = () => {
    if (!onRemove) return
    const el = ref.current
    const next = (el?.nextElementSibling ?? el?.previousElementSibling)?.querySelector<HTMLElement>('button, input')
    setOut(true)
    window.setTimeout(() => {
      onRemove()
      next?.focus()
      announce(`Removed ${name}`)
    }, 150)
  }
  const start = on ? (
    <Check className={cx(s.icon, 'flex-none')} aria-hidden />
  ) : leading ? (
    <span className="-ml-1 flex flex-none items-center" aria-hidden>{leading}</span>
  ) : Icon ? (
    <Icon className={cx(s.icon, 'flex-none text-icon')} aria-hidden />
  ) : null
  const body = (
    <>
      {start}
      <span className="min-w-0 truncate">{children}</span>
    </>
  )
  return (
    <span
      ref={ref}
      onKeyDown={onRemove ? (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove() } } : undefined}
      className={cx(
        'inline-flex max-w-80 flex-none items-center overflow-hidden whitespace-nowrap rounded-pill font-medium transition-[opacity,max-width,margin,background-color,color,box-shadow] duration-150',
        s.box,
        on ? 'bg-accent-soft text-accent-ink ring-1 ring-inset ring-info-line' : 'bg-surface text-ink-2 ring-1 ring-inset ring-ink/14',
        onRemove && (size === 'lg' ? 'pr-1' : 'pr-0.5'),
        onClick && (on ? 'hover:brightness-95' : 'hover:bg-hover'),
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
        out && 'ml-0 max-w-0 pl-0 pr-0 opacity-0',
        className,
      )}
    >
      {onClick ? (
        <button
          type="button"
          aria-pressed={selected}
          onClick={onClick}
          className={cx('-mx-1 inline-flex min-w-0 cursor-pointer focus-visible:outline-none items-center self-stretch rounded-pill px-1 transition-[scale] duration-100 active:scale-[0.97] motion-reduce:transition-none', size === 'lg' ? 'gap-1.5' : 'gap-1')}
        >
          {body}
        </button>
      ) : body}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={remove}
          className={cx(
            'grid flex-none cursor-pointer place-items-center rounded-pill transition-colors focus-visible:bg-current/15 focus-visible:outline-none',
            s.remove,
            on ? 'hover:bg-current/15' : 'hover:bg-inverse hover:text-on-inverse',
          )}
        >
          <X className={s.x} aria-hidden />
        </button>
      )}
    </span>
  )
}

/* ---------- Notice ---------- */

type NoticeTone = 'info' | 'warn' | 'ok' | 'bad' | 'neutral'

export type NoticeVariant = 'card' | 'outline' | 'soft' | 'solid'

const noticeTones: Record<NoticeTone, { tile: string; Icon: LucideIcon }> = {
  info: { tile: 'bg-accent-soft text-accent-ink', Icon: Info },
  warn: { tile: 'bg-warn-soft text-warn', Icon: AlertTriangle },
  ok: { tile: 'bg-ok-soft text-ok', Icon: CircleCheck },
  bad: { tile: 'bg-bad-soft text-bad', Icon: CircleX },
  neutral: { tile: 'bg-hover text-ink-2', Icon: Info },
}

/** The box of a notice by variant and tone: its fill and edge, and the color of a bare icon (soft and solid have no tile). */
const noticeBoxes: Record<Exclude<NoticeVariant, 'card'>, Record<NoticeTone, { box: string; icon?: string }>> = {
  outline: {
    info: { box: 'bg-surface ring-1 ring-inset ring-info-line' },
    warn: { box: 'bg-surface ring-1 ring-inset ring-warn-line' },
    ok: { box: 'bg-surface ring-1 ring-inset ring-ok-line' },
    bad: { box: 'bg-surface ring-1 ring-inset ring-bad-line' },
    neutral: { box: 'bg-surface ring-1 ring-inset ring-ink/14' },
  },
  soft: {
    info: { box: 'bg-accent-soft ring-1 ring-inset ring-info-line', icon: 'text-accent-ink' },
    warn: { box: 'bg-warn-soft ring-1 ring-inset ring-warn-line', icon: 'text-warn' },
    ok: { box: 'bg-ok-soft ring-1 ring-inset ring-ok-line', icon: 'text-ok' },
    bad: { box: 'bg-bad-soft ring-1 ring-inset ring-bad-line', icon: 'text-bad' },
    neutral: { box: 'bg-tonal ring-1 ring-inset ring-line', icon: 'text-ink-2' },
  },
  solid: {
    info: { box: 'bg-accent text-on-accent' },
    warn: { box: 'bg-warn text-surface' },
    ok: { box: 'bg-ok text-surface' },
    bad: { box: 'bg-bad-solid text-on-bad-solid' },
    neutral: { box: 'bg-inverse text-on-inverse' },
  },
}

/**
 * A notice: a tinted icon tile, a bold title, an optional line (children), an action on the right and an optional
 * dismiss. `variant` sets the box: `card` (a white raised card, the default), `outline` (white with an edge of the
 * tone), `soft` (a tinted fill) or `solid` (a strong fill with light text). On a page's first render it is simply
 * there. One that appears later passes `appear` (it opens in 200ms and closes in 150ms) and `announce` (said once,
 * politely). `alert` is for an error that blocks. After a dismiss, focus moves to the next control on the page.
 * `compact` is the small form for errors inside forms.
 */
interface NoticeProps {
  tone?: NoticeTone
  variant?: NoticeVariant
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  icon?: LucideIcon
  onDismiss?: () => void
  dismissLabel?: string
  compact?: boolean
  alert?: boolean
  appear?: boolean
  announce?: string
  className?: string
}

export function Notice({ tone = 'neutral', variant = 'card', title, children, action, icon, onDismiss, dismissLabel = 'Dismiss', compact = false, alert = false, appear = false, announce: say, className }: NoticeProps) {
  const t = noticeTones[tone]
  const Icon = icon ?? t.Icon
  const v = variant === 'card' ? null : noticeBoxes[variant][tone]
  const tiled = variant === 'card' || variant === 'outline'
  const solid = variant === 'solid'
  const ref = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(!appear)
  const [closing, setClosing] = useState(false)
  const [settled, setSettled] = useState(!appear)
  useEffect(() => {
    if (say) announce(say)
    if (!appear) return
    const f = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setOpen(true)))
    return () => window.cancelAnimationFrame(f)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const dismiss = () => {
    const el = ref.current
    const next = el && Array.from(document.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'))
      .find((n) => !el.contains(n) && (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
    setSettled(false)
    setClosing(true)
    window.setTimeout(() => { onDismiss?.(); next?.focus() }, 160)
  }
  const shown = open && !closing
  return (
    <div
      ref={ref}
      role={alert ? 'alert' : 'note'}
      onTransitionEnd={(e) => { if (e.target === e.currentTarget && shown) setSettled(true) }}
      className={cx('grid transition-[grid-template-rows,opacity]', shown ? 'grid-rows-[1fr] opacity-100 duration-200 ease-out' : 'grid-rows-[0fr] opacity-0 duration-150 ease-in', className)}
    >
      <div className={cx('min-h-0', !settled && 'overflow-hidden')}>
        <div
          className={cx(
            'flex items-start',
            tiled ? 'gap-3' : 'gap-2.5',
            compact ? 'rounded-item px-3 py-2' : 'rounded-float px-3.5 py-3',
            v ? v.box : cx('bg-surface', compact ? 'ring-1 ring-ink/10' : 'shadow-card'),
          )}
        >
          {tiled ? (
            <span className={cx('grid flex-none place-items-center', compact ? 'size-6 rounded-chip' : 'size-8 rounded-item', t.tile)}>
              <Icon className={compact ? 'size-3.5' : 'size-4'} strokeWidth={2} aria-hidden />
            </span>
          ) : (
            <Icon className={cx('flex-none', compact ? 'size-4 self-center' : 'size-5', v?.icon)} strokeWidth={2} aria-hidden />
          )}
          <div className={cx('min-w-0 flex-1', compact ? 'self-center' : tiled && 'pt-0.5')}>
            {title && <div className={cx('text-sm font-semibold', !solid && 'text-ink')}>{title}</div>}
            {children && (
              <div className={cx('text-sm', solid ? (title ? 'mt-0.5 opacity-90' : '') : title ? cx('mt-0.5', tiled ? 'text-muted' : 'text-ink-2') : 'text-ink')}>
                {children}
              </div>
            )}
          </div>
          {(action || onDismiss) && (
            <div className="flex flex-none items-center gap-1.5 self-center">
              {action}
              {onDismiss && (solid ? (
                <button
                  type="button"
                  aria-label={dismissLabel}
                  title={dismissLabel}
                  onClick={dismiss}
                  className="grid size-7 place-items-center rounded-item outline-none hover:bg-current/15 active:bg-current/25 focus-visible:ring-2 focus-visible:ring-current"
                >
                  <X className="size-4" aria-hidden />
                </button>
              ) : (
                <IconButton size="sm" label={dismissLabel} onClick={dismiss}><X className="size-4" aria-hidden /></IconButton>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** A color mark: a circle, or a square with 2px corners. */
export function Dot({ color, size = 8, shape = 'circle' }: { color: string; size?: number; shape?: 'circle' | 'square' }) {
  return <span className={cx('inline-block flex-none', shape === 'square' ? 'rounded-[2px]' : 'rounded-full')} style={{ width: size, height: size, background: color }} aria-hidden />
}

export type TagSize = 'sm' | 'md' | 'lg'

/** The mark size, gap and text of each size. */
const tagSizes: Record<TagSize, { mark: number; gap: string; name: string; code: string }> = {
  sm: { mark: 6, gap: 'gap-1.5', name: 'text-xs', code: 'text-xs' },
  md: { mark: 8, gap: 'gap-2', name: '', code: 'text-xs' },
  lg: { mark: 12, gap: 'gap-2.5', name: '', code: 'text-sm' },
}

interface TagProps {
  name: ReactNode
  /** The short code, in the code face. */
  code?: string
  /** The record color. Without one the mark is `chart-neutral`. */
  color?: string | null
  /** Follows the code: "· Northwind". */
  detail?: ReactNode
  /** `sm` for dense tables, `md` (default) for rows and lists, `lg` for a page title (the name keeps the title's weight). */
  size?: TagSize
  /** `stacked`: the code under the name (default). `inline`: name and code on one line. */
  layout?: 'stacked' | 'inline'
  /** The color mark: `dot` (default) or `square`. */
  mark?: 'dot' | 'square'
  className?: string
}

/**
 * A named record (a team, a category) with its own color and code: plain text with a color mark, never a pill, never a
 * status and not clickable. Stacked, the mark is centered beside the name and the code under it, and name and code share
 * one left edge. Inline, the code follows the name on one line.
 */
export function Tag({ name, code, color, detail, size = 'md', layout = 'stacked', mark = 'dot', className }: TagProps) {
  const s = tagSizes[size]
  const lg = size === 'lg'
  const meta = (code || detail) && (
    <>
      {code && <span className="font-mono">{code}</span>}
      {code && detail && ' · '}
      {detail}
    </>
  )
  const nameEl = <span className={cx('truncate', s.name, !lg && 'font-medium')}>{name}</span>
  const metaEl = meta && <span className={cx('truncate font-normal text-subtle', s.code, layout === 'inline' && 'flex-none')}>{meta}</span>
  return (
    <span className={cx('inline-flex min-w-0 items-center', s.gap, className)}>
      <Dot color={color ?? 'var(--color-chart-neutral)'} size={s.mark} shape={mark === 'square' ? 'square' : 'circle'} />
      {layout === 'inline' ? (
        <span className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">{nameEl}{metaEl}</span>
      ) : (
        <span className="flex min-w-0 flex-col">{nameEl}{metaEl}</span>
      )}
    </span>
  )
}

/** The soft tints of the initials circle: a background and the dark step of the same hue (6.4 to 8.1 to 1 on its tint). */
const avatarColors = [1, 2, 3, 4, 5, 6, 7].map((n) => `var(--color-avatar-${n}-bg):var(--color-avatar-${n}-fg)`)

/** The six sizes: 20 inside a line of text, 24 dense tables, 28 rows and lists, 32 pick lists and menus, 40 headers and cards, 64 profile. */
const AVATAR_SIZES = [20, 24, 28, 32, 40, 64] as const
export type AvatarSize = (typeof AVATAR_SIZES)[number]
const snapSize = (n: number): AvatarSize => AVATAR_SIZES.reduce<AvatarSize>((best, s) => (Math.abs(s - n) < Math.abs(best - n) ? s : best), 28)

const statusDots = { online: 'bg-ok', away: 'bg-warn', offline: 'bg-icon' } as const
const statusWords = { online: 'Online', away: 'Away', offline: 'Offline' } as const

interface AvatarProps {
  name: string
  size?: number
  /** The photo. The initials are always underneath; the photo fades in over them. */
  src?: string | null
  /** What the color is chosen from, so it stays the same when the name changes (the user id). Defaults to the name. */
  seed?: string | number
  /** The avatar stands alone, without the name beside it: it is then read out as the name. Otherwise it is decoration. */
  alone?: boolean
  /** A status dot with a text equivalent, read out with the name. */
  status?: keyof typeof statusDots
}

/**
 * A person: initials on a soft tint, or the photo over them. A photo that has not loaded, or fails, leaves the
 * initials, so the avatar is never blank and never changes size. Beside a visible name it is hidden from screen readers.
 */
export function Avatar({ name, size = 28, src, seed, alone = false, status }: AvatarProps) {
  const px = snapSize(size)
  const [bg, fg] = (avatarColors[[...String(seed ?? name)].reduce((a, c) => a + c.charCodeAt(0), 0) % avatarColors.length] ?? 'var(--color-avatar-1-bg):var(--color-avatar-1-fg)').split(':')
  const [seen, setSeen] = useState<{ src: string; ok: boolean } | null>(null)
  const photo = !!src && !(seen?.src === src && !seen.ok)
  const loaded = !!src && seen?.src === src && seen.ok
  const named = alone || !!status
  const dot = Math.max(8, Math.round(px * 0.3))
  return (
    <span
      role={named ? 'img' : undefined}
      aria-label={named ? (status ? `${name}, ${statusWords[status]}` : name) : undefined}
      aria-hidden={named ? undefined : true}
      className="relative inline-grid flex-none select-none place-items-center rounded-full font-semibold ring-1 ring-inset ring-ink/6"
      style={{ width: px, height: px, background: bg, color: fg, fontSize: Math.max(10, Math.round(px * 0.38)) }}
    >
      {initials(name)}
      {photo && (
        <img
          key={src}
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          ref={(el) => { if (el?.complete && el.naturalWidth > 0 && !loaded) setSeen({ src: src ?? '', ok: true }) }}
          onLoad={() => setSeen({ src: src ?? '', ok: true })}
          onError={() => setSeen({ src: src ?? '', ok: false })}
          className={cx('absolute inset-0 size-full rounded-full object-cover transition-opacity duration-150', loaded ? 'opacity-100' : 'opacity-0')}
        />
      )}
      {status && <span className={cx('absolute -bottom-px -right-px rounded-full ring-2 ring-(--avatar-ring,var(--color-surface))', statusDots[status])} style={{ width: dot, height: dot }} aria-hidden />}
    </span>
  )
}

/** One person of an AvatarStack. `title` is the hover text (for example where they are). */
export interface StackPerson {
  key: string
  name: string
  src?: string | null
  seed?: string | number
  title?: string
}

/**
 * Overlapping avatars with a "+N" for the rest. Hover or focus opens the stack by 6px (200ms). The ring takes the color
 * set in `--avatar-ring` (the surface by default), so a row that highlights can pass its own. Everyone is named in text:
 * each avatar is read as its name and the +N says who is left, so the hover text is only a bonus.
 */
export function AvatarStack({ people, max = 4, size = 28, label }: { people: readonly StackPerson[]; max?: number; size?: number; label?: string }) {
  const px = snapSize(size)
  const shown = people.slice(0, max)
  const rest = people.slice(max)
  const ring = 'ring-2 ring-(--avatar-ring,var(--color-surface))'
  return (
    <span role="group" aria-label={label ?? `${people.length} ${people.length === 1 ? 'person' : 'people'}`} className="avatar-stack inline-flex items-center">
      {shown.map((p) => (
        <span key={p.key} title={p.title ?? p.name} className={cx('avatar-stack-item inline-flex rounded-full', ring)}>
          <Avatar name={p.name} src={p.src} seed={p.seed} size={px} alone />
        </span>
      ))}
      {rest.length > 0 && (
        <span
          role="img"
          aria-label={`and ${rest.length} more: ${rest.map((r) => r.name).join(', ')}`}
          title={rest.map((r) => r.name).join(', ')}
          className={cx('avatar-stack-item grid flex-none place-items-center rounded-full bg-tonal text-xs font-semibold text-ink-2', ring)}
          style={{ width: px, height: px }}
        >
          +{rest.length}
        </span>
      )}
    </span>
  )
}

/** The name style of each Person size: inherited in rows and tables, larger in headers and on the profile. */
const personNameClass: Partial<Record<AvatarSize, string>> = {
  40: 'text-base font-semibold',
  64: 'text-xl font-semibold tracking-tight',
}

interface PersonProps {
  name: string
  /** The muted second line (a designation, an email). */
  sub?: ReactNode
  /** A code after the name and a dot, such as a staff number. */
  code?: string | null
  src?: string | null
  size?: number
  /** Replaces the plain name, for a name that is a button or a link. The avatar still uses `name`. */
  children?: ReactNode
  className?: string
}

/**
 * A person in a row, a table cell, a card or a header: the avatar, the name (cut with an ellipsis) and a muted second
 * line. Every place that shows a person uses this, `PersonTag` or `PersonList`, so a person looks the same everywhere.
 */
export function Person({ name, sub, src, code, size = 28, children, className }: PersonProps) {
  const px = snapSize(size)
  const shownName = children ?? <span className={cx('truncate', personNameClass[px] ?? 'font-medium')}>{name}</span>
  return (
    <span className={cx('flex min-w-0 items-center', px >= 40 ? 'gap-3' : 'gap-2.5', className)}>
      <Avatar name={name} src={src} size={px} />
      <span className="flex min-w-0 flex-col leading-tight">
        {code ? (
          <span className="flex min-w-0 items-baseline gap-1.5">
            {shownName}
            <span className="flex-none text-faint" aria-hidden>·</span>
            <span className="flex-none font-mono text-xs font-normal text-subtle">{code}</span>
          </span>
        ) : shownName}
        {sub && <span className="truncate text-xs font-normal text-subtle">{sub}</span>}
      </span>
    </span>
  )
}

/**
 * A person named inside a sentence, a change note or a list: a 20px avatar and the name, on the line of text. Without
 * `src` the avatar shows the initials.
 */
export function PersonTag({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  return (
    <span className={cx('inline-flex max-w-full items-center gap-1.5 align-middle', className)}>
      <Avatar name={name} src={src} size={20} />
      <span className="truncate font-medium">{name}</span>
    </span>
  )
}

/** A person of a PersonList. */
export interface PersonListItem {
  name: string
  src?: string | null
}

/** Several people, each as a PersonTag, wrapping onto more lines; `empty` when there is nobody. */
export function PersonList({ people, empty = '—' }: { people: readonly PersonListItem[]; empty?: ReactNode }) {
  if (people.length === 0) return <span className="text-subtle">{empty}</span>
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {people.map((p, i) => <PersonTag key={`${p.name}:${i}`} name={p.name} src={p.src} />)}
    </span>
  )
}

type StatTone = 'warn' | 'good' | 'bad'

/** The figure stays ink. The status is carried by the note: its color, an icon and the words. */
const statTones: Record<StatTone, { note: string; bar: string; Icon: LucideIcon }> = {
  warn: { note: 'text-warn', bar: 'bg-warn', Icon: AlertTriangle },
  good: { note: 'text-ok', bar: 'bg-ok', Icon: CircleCheck },
  bad: { note: 'text-bad', bar: 'bg-bad', Icon: CircleX },
}

/**
 * Number card. `progress` (0–1) draws a bar under the value. With `to` the card links to the detail page and lifts
 * on hover; with `onClick` it is a button; `active` marks it as the selected filter.
 */
interface StatProps {
  label: ReactNode
  value: ReactNode
  /** Word after the figure ("h", "people"), smaller and muted. */
  unit?: ReactNode
  note?: ReactNode
  tone?: StatTone
  progress?: number
  /** An icon in a round-cornered chip at the top right; it tilts and grows a little on hover. */
  icon?: LucideIcon
  /** Colors the chip and the figure (a figure that needs a look): good, warn or bad. Without it the chip is the accent. */
  highlight?: StatTone
  /** A change since before, under the note ("+3% on last week"); `down` shows a falling arrow. Green unless `down`. */
  delta?: ReactNode
  down?: boolean
  /** A graph between the figure and the note (StatSegments, StatDots). */
  graph?: ReactNode
  /** A graph to the right of the figure (StatColumns). */
  side?: ReactNode
  /** A graph across the bottom edge of the card, edge to edge (StatArea). */
  bottom?: ReactNode
  to?: string
  onClick?: () => void
  /** The card opens something (a dialog) instead of toggling a filter: it shows the arrow too and is not a toggle. */
  opens?: boolean
  active?: boolean
  /** The first load: after 300ms the figure and note become placeholders of the same size (kept 400ms). */
  loading?: boolean
  className?: string
  /** A smaller card for a page that shows the figures beside something else: a small figure, no graphs. */
  compact?: boolean
}

/** The note line of a stat: the tone's icon and color, then the words. */
function StatNote({ tone, children }: { tone?: StatTone; children: ReactNode }) {
  const t = tone && statTones[tone]
  return (
    <span className={cx('flex items-center gap-1.5 text-xs', t ? t.note : 'text-subtle')}>
      {t && <t.Icon className="size-3.5 flex-none" strokeWidth={2.2} aria-hidden />}
      {children}
    </span>
  )
}

const highlightText: Record<StatTone, string> = { good: 'text-ok', warn: 'text-warn', bad: 'text-bad' }
const highlightChip: Record<StatTone, string> = { good: 'bg-ok-soft text-ok', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad' }

/** True one frame after mounting: graphs grow in from nothing once. */
function useGrowIn() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const f = window.requestAnimationFrame(() => setOn(true))
    return () => window.cancelAnimationFrame(f)
  }, [])
  return on
}

type GraphTone = StatTone | 'accent'
const graphStroke: Record<GraphTone, string> = { good: 'var(--color-ok)', warn: 'var(--color-warn)', bad: 'var(--color-bad)', accent: 'var(--color-accent)' }
const graphFill: Record<GraphTone, string> = { good: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad', accent: 'bg-accent' }

/**
 * A line with a soft area under it across the whole bottom edge of a Stat (`bottom`). It draws itself in once. The first
 * and last values set the shape; the figure and the note above carry the numbers.
 */
export function StatArea({ data, tone = 'accent', height = 44 }: { data: readonly number[]; tone?: GraphTone; height?: number }) {
  const id = useId()
  if (data.length < 2) return null
  const w = 200
  const lo = Math.min(...data)
  const hi = Math.max(...data)
  const pts = data.map((d, i) => `${(i / (data.length - 1)) * w},${height - 4 - ((d - lo) / Math.max(1e-9, hi - lo)) * (height - 8)}`)
  const line = `M${pts.join(' L')}`
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="mt-1 block w-full" style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={graphStroke[tone]} stopOpacity=".28" />
          <stop offset="1" stopColor={graphStroke[tone]} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#${id})`} className="trend-fade" />
      <path d={line} fill="none" stroke={graphStroke[tone]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="trend-draw" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Small columns that grow up from the base beside a figure (`side`); the last one is the strong one. One column per item, for example per person. */
export function StatColumns({ data, tone = 'accent', height = 40, width = 56, className }: { data: readonly number[]; tone?: GraphTone; height?: number; /** In pixels. Default 56. */ width?: number; className?: string }) {
  const on = useGrowIn()
  const hi = Math.max(...data, 1)
  return (
    <span className={cx('flex flex-none items-end gap-[3px]', className)} style={{ height, width: className ? undefined : width }} aria-hidden>
      {data.map((d, i) => (
        <span key={i} className="flex h-full flex-1 items-end">
          <span
            className={cx('block w-full origin-bottom rounded-[3px] transition-transform duration-500 ease-out motion-reduce:transition-none', graphFill[tone], i === data.length - 1 ? 'opacity-100' : 'opacity-35')}
            style={{ height: `${Math.max(10, (d / hi) * 100)}%`, transform: `scaleY(${on ? 1 : 0})`, transitionDelay: `${i * 45}ms` }}
          />
        </span>
      ))}
    </span>
  )
}

/** One segment per item (a person): the first `done` are filled, left to right, one after another. For `graph`. */
export function StatSegments({ total, done, tone = 'good' }: { total: number; done: number; tone?: GraphTone }) {
  const on = useGrowIn()
  return (
    <span className="my-1 flex gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
          <span className={cx('block h-full w-full origin-left rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none', graphFill[tone])} style={{ transform: `scaleX(${on && i < done ? 1 : 0})`, transitionDelay: `${i * 50}ms` }} />
        </span>
      ))}
    </span>
  )
}

/** One dot per day: the first `total - left` are gray (gone), the rest are accent rings (left). For `graph`. */
export function StatDots({ total, left }: { total: number; left: number }) {
  const on = useGrowIn()
  return (
    <span className="my-1.5 flex flex-wrap gap-[5px]" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx('size-[9px] rounded-full transition-[transform,background-color] duration-300 motion-reduce:transition-none', i < total - left ? 'bg-ink/25' : 'bg-accent ring-2 ring-accent/25')} style={{ transform: `scale(${on ? 1 : 0})`, transitionDelay: `${i * 18}ms` }} />
      ))}
    </span>
  )
}

export function Stat({ label, value, unit, note, tone, progress, icon: Icon, highlight, delta, down, graph, side, bottom, to, onClick, opens, active, loading = false, className, compact = false }: StatProps) {
  const t = (tone && statTones[tone]) || { note: 'text-subtle', bar: 'bg-accent' }
  const placeholder = useSpinnerGate(loading, 300, 400)
  const body = (
    <>
      <span className="flex items-start justify-between gap-3 text-sm text-muted">
        <span className={cx('flex items-center', compact ? 'min-h-6 text-xs' : 'min-h-8')}>{label}</span>
        <span className="flex flex-none items-center gap-2">
          {(to || opens) && <ArrowUpRight className="size-3.5 translate-y-0.5 text-faint opacity-0 transition-[opacity,translate,color] duration-150 group-hover:translate-y-0 group-hover:text-accent group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none" aria-hidden />}
          {Icon && (
            <span className={cx('stat-chip grid place-items-center rounded-item', compact ? 'size-6' : 'size-8', highlight ? highlightChip[highlight] : 'bg-accent-soft text-accent-ink')}>
              <Icon className={compact ? 'size-3.5' : 'size-4'} aria-hidden />
            </span>
          )}
        </span>
      </span>
      {loading ? (
        placeholder ? <Skeleton className="my-1 h-9 w-24" /> : <span className="invisible my-1 text-3xl">0</span>
      ) : (
        <span className="flex items-end justify-between gap-3">
          <Figure value={value} unit={unit} size={compact ? 'small' : 'stat'} className={cx('my-0.5', highlight && highlightText[highlight])} />
          {!compact && side}
        </span>
      )}
      {!loading && !compact && graph}
      {progress !== undefined && !loading && <Progress value={progress} className="my-1" barClassName={progress >= 1 ? 'bg-ok' : highlight ? `${statTones[highlight].bar}` : t.bar} />}
      {loading ? (placeholder && <Skeleton className="h-3 w-3/5" />) : (
        (note || delta) && (
          <span className="flex items-end justify-between gap-3">
            <span className="flex min-w-0 flex-col gap-1">
              {note && <StatNote tone={tone}>{note}</StatNote>}
              {delta && (
                <span className={cx('flex items-center gap-1 text-xs font-medium', down ? 'text-bad' : 'text-ok')}>
                  {down ? <TrendingDown className="size-3" aria-hidden /> : <TrendingUp className="size-3" aria-hidden />}
                  {delta}
                </span>
              )}
            </span>
          </span>
        )
      )}
      {!loading && !compact && bottom && <span className="-mx-4 -mb-4 mt-1 block">{bottom}</span>}
    </>
  )
  const cls = cx('card-enter stat-card group flex min-w-0 flex-col overflow-hidden rounded-float border border-line bg-surface text-left', compact ? 'gap-0.5 p-3' : 'gap-1 p-4', 'text-ink no-underline shadow-card', active && 'ring-2 ring-accent/40', (to || onClick) && 'lift cursor-pointer', className)
  if (to) return <Link to={to} className={cls}>{body}</Link>
  if (onClick) return <button type="button" onClick={onClick} aria-pressed={opens ? undefined : active} aria-haspopup={opens ? 'dialog' : undefined} className={cls}>{body}</button>
  return <div className={cls}>{body}</div>
}

/** A number inside a StatCells block. With `to` the cell is a link. */
export interface StatCellItem {
  key: string
  label: ReactNode
  value: ReactNode
  unit?: ReactNode
  note?: ReactNode
  tone?: StatTone
  to?: string
}

const statCellColumns = { 2: 'grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4' } as const

/**
 * Several numbers side by side in one card (no lines between them, only space). Use it inside a Card, as the one place
 * for a group of related numbers, instead of a row of separate Stat cards.
 */
export function StatCells({ items, columns = 2, className }: { items: readonly StatCellItem[]; columns?: 2 | 3 | 4; className?: string }) {
  return (
    <div className={cx('grid gap-x-6 gap-y-1 p-2', statCellColumns[columns], className)}>
      {items.map((it) => {
        const cell = (
          <>
            <span className="text-sm text-muted">{it.label}</span>
            <Figure value={it.value} unit={it.unit} />
            {it.note && <StatNote tone={it.tone}>{it.note}</StatNote>}
          </>
        )
        const cls = 'flex min-w-0 flex-col gap-1 rounded-item p-3'
        return it.to
          ? <Link key={it.key} to={it.to} className={cx(cls, 'text-ink no-underline transition-colors hover:bg-hover')}>{cell}</Link>
          : <div key={it.key} className={cls}>{cell}</div>
      })}
    </div>
  )
}

/** Bar fill color by status. Color is never the only cue: write the status in words next to the bar (ProgressNote). */
type ProgressState = 'ok' | 'warn' | 'bad'
const progressFills: Record<ProgressState, string> = { ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad' }

/**
 * Progress bar, 0–1, on a pale accent track. `marker` (0–1) draws a tick with a white edge, for example where
 * "expected by today" sits, so it shows on the fill and on the track. `state` colors the fill; `valueText` is read by
 * screen readers ("17 of 40 tasks"). The fill slides in once when the bar first shows and glides when the value
 * changes (250ms, a transform, so nothing reflows); the color changes in 150ms.
 */
interface ProgressProps {
  value?: number
  className?: string
  barClassName?: string
  state?: ProgressState
  /** A color from the data (a series color); otherwise the accent or the state color. */
  color?: string
  marker?: number
  label?: string
  valueText?: string
  /** The thickness of the bar: `sm` 6px, `md` 8px (default), `lg` 12px. */
  size?: 'sm' | 'md' | 'lg'
  /** A height class, in place of `size`. */
  height?: string
}

const progressSizes = { sm: 'h-1.5', md: 'h-2', lg: 'h-3' } as const

export function Progress({ value, className, barClassName = 'bg-accent', state, color, marker, label, valueText, size = 'md', height = progressSizes[size] }: ProgressProps) {
  const pct = Math.max(0, Math.min(value || 0, 1)) * 100
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const f = window.requestAnimationFrame(() => setShown(true))
    return () => window.cancelAnimationFrame(f)
  }, [])
  return (
    <span
      className={cx('relative block', className)}
      role="progressbar" aria-label={label} aria-valuetext={valueText} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
    >
      <span className={cx('relative block overflow-hidden rounded-full bg-track', height)}>
        <span
          className={cx('absolute inset-0 block rounded-full transition-[translate,background-color] duration-250 ease-[cubic-bezier(.4,0,.6,1)]', state ? progressFills[state] : barClassName)}
          style={{ translate: `${shown ? pct - 100 : -100}% 0`, ...(color && !state ? { background: color } : null) }}
        />
      </span>
      {marker !== undefined && <span className="absolute -inset-y-[3px] w-0.5 -translate-x-1/2 rounded-[1px] bg-inverse ring-1 ring-surface" style={{ left: `${Math.min(Math.max(marker, 0), 1) * 100}%` }} aria-hidden />}
    </span>
  )
}

const noteTones: Record<ProgressState, { Icon: LucideIcon; text: string }> = {
  ok: { Icon: CircleCheck, text: 'text-ok' },
  warn: { Icon: AlertTriangle, text: 'text-warn' },
  bad: { Icon: CircleX, text: 'text-bad' },
}

/** The words under a bar: the status with its icon on the left (the meaning, not only a color), a detail on the right. */
export function ProgressNote({ state, children, detail }: { state?: ProgressState; children?: ReactNode; detail?: ReactNode }) {
  const tone = state && noteTones[state]
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 text-xs text-subtle">
      <span className={cx('inline-flex items-center gap-1', tone?.text)}>
        {tone && <tone.Icon className="size-3.5 flex-none" strokeWidth={2.2} aria-hidden />}
        {children}
      </span>
      {detail && <span className="tabular">{detail}</span>}
    </div>
  )
}

/** One row of a BarList. `color` is the series color (a swatch before the name and the bar), `code` a short mono code. */
export interface BarListItem {
  key: string
  name?: string | null
  code?: string | null
  value: number
  color?: string
}

/**
 * A ranked list: the name, its value and share on one line, and a bar under it. The bar is as long as the value is
 * against the largest, never under 2% so a small value stays visible. Share is of `total`. Not color alone: the numbers
 * are written out. `format` writes a value ("$1,200", "40%"); `unit` names it for screen readers ("dollars").
 */
export function BarList({ items, total, format = (n) => n.toLocaleString(), unit, className }: { items: readonly BarListItem[]; total: number; format?: (value: number) => string; unit?: string; className?: string }) {
  const max = Math.max(...items.map((i) => i.value), 0.0001)
  return (
    <ul className={cx('flex flex-col gap-3.5', className)}>
      {items.map((i) => (
        <li key={i.key} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              {i.color && <span className="size-2.5 flex-none rounded-chip" style={{ background: i.color }} aria-hidden />}
              <span className={cx('truncate font-medium', !i.name && 'font-mono')}>{i.name || i.key}</span>
              {i.code && i.name && <span className="truncate font-mono text-xs text-subtle">{i.code}</span>}
            </span>
            <span className="tabular flex-none"><b className="font-semibold">{format(i.value)}</b> <span className="text-subtle">{total ? Math.round((i.value / total) * 100) : 0}%</span></span>
          </div>
          <Progress value={i.value > 0 ? Math.max(0.02, i.value / max) : 0} color={i.color} label={i.name || i.key} valueText={unit ? `${i.value.toLocaleString()} ${unit}` : format(i.value)} />
        </li>
      ))}
    </ul>
  )
}

const FIGURE_NUMBER = /^([^\d-]*)(-?\d[\d,]*(?:\.\d+)?)(.*)$/

/** Splits "$1,490.50 h" into its prefix, number (with its decimals and grouping) and suffix, or null when it has no number. */
function parseFigure(text: string) {
  const m = FIGURE_NUMBER.exec(text)
  if (!m) return null
  const raw = m[2] ?? ''
  return { prefix: m[1] ?? '', n: Number(raw.replace(/,/g, '')), decimals: (raw.split('.')[1] ?? '').length, grouped: raw.includes(','), suffix: m[3] ?? '' }
}

function formatFigure(n: number, p: NonNullable<ReturnType<typeof parseFigure>>): string {
  const [whole = '', fraction] = n.toFixed(p.decimals).split('.')
  const grouped = p.grouped ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : whole
  return p.prefix + grouped + (fraction ? `.${fraction}` : '') + p.suffix
}

/**
 * A number that counts up to its value over 700 ms, the first time it shows (from zero) and again when it changes (from
 * the old value). The text keeps its prefix, grouping, decimals and suffix. Screen readers get the final value at once.
 * Under reduced motion the value shows as it is.
 */
function CountUp({ value }: { value: string | number }) {
  const reduced = useReducedMotion()
  const text = String(value)
  const parsed = parseFigure(text)
  const target = parsed?.n
  const from = useRef(reduced || target === undefined ? target ?? 0 : 0)
  const [shown, setShown] = useState(from.current)
  useEffect(() => {
    if (target === undefined || reduced) return
    const a = from.current
    if (a === target) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / MOTION.countUp))
      const current = a + (target - a) * (1 - Math.pow(1 - k, 3))
      from.current = current
      setShown(current)
      if (k < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [target, reduced])
  if (!parsed || reduced) return <>{text}</>
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{formatFigure(shown, parsed)}</span>
    </>
  )
}

/**
 * A figure with its unit: semibold, tabular, the unit smaller and muted on the same baseline. `hero` is the one big
 * number of a screen. A number counts up to its value (see CountUp); text that is not a number fades in when it changes.
 */
export function Figure({ value, unit, size = 'stat', className }: { value: ReactNode; unit?: ReactNode; size?: 'small' | 'stat' | 'hero'; className?: string }) {
  // A one-letter unit sits against the number ("36.5h", "40%"); a word ("people") keeps a space
  const tight = typeof unit === 'string' && unit.length === 1
  return (
    <span className={cx('tabular inline-flex items-baseline', !tight && 'gap-1', className)}>
      {(typeof value === 'string' || typeof value === 'number') && parseFigure(String(value)) ? (
        <span className={cx('font-semibold tracking-tight', size === 'hero' ? 'text-display' : size === 'small' ? 'text-xl' : 'text-3xl')}><CountUp value={value} /></span>
      ) : (
        <span key={typeof value === 'string' || typeof value === 'number' ? value : undefined} className={cx('figure-swap font-semibold tracking-tight', size === 'hero' ? 'text-display' : size === 'small' ? 'text-xl' : 'text-3xl')}>{value}</span>
      )}
      {unit && <span className="text-lg font-medium text-subtle">{unit}</span>}
    </span>
  )
}

/** The shape of a `Skeleton`: a line of text, a block (a chart, an image) or a circle (an avatar). */
export type SkeletonShapeKind = 'line' | 'block' | 'circle'

interface SkeletonProps {
  /** A number is pixels, a string any CSS length. Default the full width; a circle is as wide as it is tall. */
  width?: number | string
  /** Default 12px for a line, 64px for a block and 32px for a circle. */
  height?: number | string
  /** Default `line`. */
  shape?: SkeletonShapeKind
  className?: string
  style?: CSSProperties
}

const SKELETON_HEIGHTS: Record<SkeletonShapeKind, number> = { line: 12, block: 64, circle: 32 }

/** Gray shimmering block shown while data loads, sized to the content it stands in for. */
export function Skeleton({ width, height, shape = 'line', className, style }: SkeletonProps) {
  // With a className the caller sizes it; otherwise the props and the shape do.
  if (className !== undefined) return <span aria-hidden className={cx('skeleton block', shape === 'circle' && 'rounded-full', className)} style={{ width, height, ...style }} />
  const h = height ?? SKELETON_HEIGHTS[shape]
  const w = width ?? (shape === 'circle' ? h : '100%')
  return <span aria-hidden className={cx('skeleton block flex-none', shape === 'circle' && 'rounded-full')} style={{ width: w, height: h, maxWidth: '100%', ...style }} />
}

/** One option of a Segmented or Tabs control. `count` is a small number after the label; an option can be `disabled`. */
export interface TabOption<V extends string = string> {
  value: V
  label: ReactNode
  icon?: LucideIcon
  count?: number | string
  disabled?: boolean
}

interface TabsProps<V extends string> {
  options: readonly TabOption<V>[]
  value: V
  onChange: (value: V) => void
  label?: string
}

interface SegmentedProps<V extends string> extends TabsProps<V> {
  size?: 'sm' | 'md'
  /** `radio` (default): a switch that filters or groups one view. `tab`: it changes which section of the page shows. */
  kind?: 'radio' | 'tab'
  /** `auto` (default): the arrow keys also select. `manual`: they only move focus; Enter or Space selects. Use manual when choosing is slow or asks to confirm. */
  activation?: 'auto' | 'manual'
}

/**
 * Switch between a few options. One near-black thumb slides under the chosen option (120ms, a transform; it does not
 * slide on first show). The options share the width evenly; the chosen one is white on the thumb and semibold. One
 * Tab stop: the arrow keys move between options, Home and End jump, an unavailable option is skipped. It scrolls
 * sideways inside its own box when it does not fit.
 */
export function Segmented<V extends string>({ options, value, onChange, label, size = 'md', kind = 'radio', activation = 'auto' }: SegmentedProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [ready, setReady] = useState(false)
  const [focusAt, setFocusAt] = useState<number | null>(null)
  useEffect(() => {
    const f = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setReady(true)))
    return () => window.cancelAnimationFrame(f)
  }, [])
  const selected = Math.max(0, options.findIndex((o) => o.value === value))
  const tabbable = focusAt ?? selected
  const enabled = options.flatMap((o, i) => (o.disabled ? [] : [i]))

  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const el = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]')
    if (!el || enabled.length === 0) return
    const at = enabled.indexOf(Number(el.dataset.i))
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? enabled[(at + 1) % enabled.length]
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? enabled[(at - 1 + enabled.length) % enabled.length]
      : e.key === 'Home' ? enabled[0]
      : e.key === 'End' ? enabled[enabled.length - 1]
      : undefined
    if (next === undefined) return
    e.preventDefault()
    refs.current[next]?.focus()
    const target = options[next]
    if (activation === 'auto' && target) onChange(target.value)
    else if (activation !== 'auto') setFocusAt(next)
  }

  return (
    <div
      role={kind === 'tab' ? 'tablist' : 'radiogroup'}
      aria-label={label}
      onKeyDown={onKeyDown}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusAt(null) }}
      style={{ '--n': options.length, '--i': selected } as CSSProperties}
      className={cx('seg relative inline-grid max-w-full auto-cols-fr grid-flow-col self-start overflow-x-auto rounded-item bg-tonal p-0.5 [scrollbar-width:none]', ready && 'seg-ready')}
    >
      <span className="seg-thumb pointer-events-none absolute inset-y-0.5 left-0.5 rounded-control bg-selected shadow-pill" aria-hidden />
      {options.map((o, i) => {
        const on = i === selected
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el }}
            type="button"
            data-i={i}
            role={kind === 'tab' ? 'tab' : 'radio'}
            {...(kind === 'tab' ? { 'aria-selected': on } : { 'aria-checked': on })}
            aria-disabled={o.disabled || undefined}
            tabIndex={i === tabbable ? 0 : -1}
            onClick={() => { if (!o.disabled) onChange(o.value) }}
            className={cx(
              'relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-control px-3.5 transition-colors duration-100 focus-visible:-outline-offset-2',
              size === 'sm' ? 'h-9 text-xs sm:h-6' : 'h-10 text-sm sm:h-7',
              on ? 'font-semibold text-on-selected' : 'font-medium text-muted hover:text-ink',
              o.disabled && 'cursor-not-allowed opacity-45 hover:text-muted',
            )}
          >
            {o.icon && <o.icon className="size-3.5" aria-hidden />}
            {o.label}
            {o.count !== undefined && (
              <span className={cx('tabular rounded-pill px-1.5 text-xs font-medium', on ? 'bg-on-selected/20 text-on-selected' : 'bg-ink/7 text-subtle')}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** The tabs of a page or card: a Segmented that changes which section shows. */
export function Tabs<V extends string>(props: TabsProps<V> & { size?: 'sm' | 'md'; activation?: 'auto' | 'manual' }) {
  return <Segmented {...props} kind="tab" />
}

/** True once the component has been on screen for `ms`: the first moments show nothing, so a fast load never flashes. */
function useAfter(ms: number): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setOn(true), ms)
    return () => window.clearTimeout(t)
  }, [ms])
  return on
}

/** The placeholders appear after 200ms of waiting. Before that the space is reserved, so nothing jumps when they show. */
const PLACEHOLDER_DELAY_MS = MOTION.skeletonDelay
/** After 10 seconds (the limit of human attention) a line says the wait is longer than usual and can offer a retry. */
const SLOW_HINT_MS = 10_000

function SlowHint({ onRetry }: { onRetry?: () => void }) {
  const slow = useAfter(SLOW_HINT_MS)
  if (!slow) return null
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-subtle">
      Still loading… this is taking longer than usual.
      {onRetry && <Button size="sm" onClick={onRetry}><RefreshCw className="size-3.5" aria-hidden />Try again</Button>}
    </p>
  )
}

/** Widths that vary from row to row, so a skeleton reads as text and not as a stack of bars. */
const SKEL_WIDTHS = ['72%', '54%', '64%', '44%', '58%', '68%', '48%', '60%']
const skelW = (i: number) => SKEL_WIDTHS[i % SKEL_WIDTHS.length]

export type SkeletonVariant = 'table' | 'list' | 'stats' | 'chart' | 'donut' | 'calendar' | 'text'

/** Height each variant reserves, so the real content takes its place without moving the page. */
function skeletonHeight(variant: SkeletonVariant, rows: number): number {
  switch (variant) {
    case 'table': return 32 + rows * 44
    case 'list': return rows * 56
    case 'stats': return 112
    case 'chart': return 170
    case 'donut': return 180
    case 'calendar': return 30 + 5 * 62
    default: return rows * 24
  }
}

/**
 * Gray shapes that look like what is loading, in the sizes of the real thing: text lines for a table or a list (not big
 * bars), stat cards, bars on a baseline, a ring with a legend, a month grid. The shapes carry no meaning and are hidden
 * from screen readers; the region around them says "Loading" once. Use it as a Card `skeleton`, or let Spinner draw it.
 */
export function SkeletonShape({ variant = 'table', rows = 5, cols = 4 }: { variant?: SkeletonVariant; rows?: number; cols?: number }) {
  if (variant === 'list') {
    return (
      <div className="flex flex-col" aria-hidden>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex h-14 items-center gap-3 border-b border-line-soft last:border-0">
            <Skeleton className="size-8 flex-none rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5" style={{ width: skelW(i) }} />
              <Skeleton className="h-3" style={{ width: skelW(i + 3) }} />
            </div>
            <Skeleton className="h-3.5 w-12 flex-none" />
          </div>
        ))}
      </div>
    )
  }
  if (variant === 'stats') {
    return (
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: cols }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-float bg-surface p-4 shadow-card">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3" style={{ width: skelW(i + 1) }} />
          </div>
        ))}
      </div>
    )
  }
  if (variant === 'chart') {
    const heights = [46, 72, 38, 86, 62, 54, 78, 44]
    return (
      <div className="flex h-[170px] items-end gap-3 border-b border-line-soft px-2 pb-0" aria-hidden>
        {heights.slice(0, Math.max(3, cols + 2)).map((h, i) => <Skeleton key={i} className="flex-1 rounded-b-none rounded-t-chip" style={{ height: `${h}%` }} />)}
      </div>
    )
  }
  if (variant === 'donut') {
    return (
      <div className="flex items-center gap-6" style={{ height: 180 }} aria-hidden>
        <div className="relative size-[150px] flex-none">
          <Skeleton className="size-full rounded-full" />
          <span className="absolute inset-[26px] rounded-full bg-surface" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {Array.from({ length: Math.min(rows, 4) }, (_, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <Skeleton className="size-2.5 flex-none rounded-full" />
              <Skeleton className="h-3.5" style={{ width: skelW(i) }} />
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (variant === 'calendar') {
    return (
      <div className="flex flex-col gap-2" aria-hidden>
        <div className="grid grid-cols-7 gap-2">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="mx-auto h-3 w-8" />)}</div>
        <div className="grid grid-cols-7 gap-2">{Array.from({ length: 35 }, (_, i) => <Skeleton key={i} className="h-[54px] rounded-control" />)}</div>
      </div>
    )
  }
  if (variant === 'text') {
    return (
      <div className="flex flex-col gap-2.5" aria-hidden>
        {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-3.5" style={{ width: i === rows - 1 ? '40%' : skelW(i) }} />)}
      </div>
    )
  }
  // table: a header line, then rows of text lines. The first column is the widest; the others are short.
  const grid = { gridTemplateColumns: `2.2fr repeat(${Math.max(1, cols - 1)}, minmax(0, 1fr))` }
  return (
    <div className="flex flex-col" aria-hidden>
      <div className="grid items-center gap-5 border-b border-line-soft pb-3" style={grid}>
        {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className="h-2.5" style={{ width: c === 0 ? '30%' : '52%' }} />)}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="grid h-11 items-center gap-5 border-b border-line-soft last:border-0" style={grid}>
          {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className="h-3.5" style={{ width: c === 0 ? skelW(r) : skelW(r + c * 3) }} />)}
        </div>
      ))}
    </div>
  )
}

/**
 * Loading placeholder for a card body or table: shapes of the size of the real content (see SkeletonShape). Nothing shows
 * for the first 200ms (the space is reserved), and the shimmer stops after about 5 seconds. The whole region is announced
 * once as "Loading", not once per row.
 */
export function Spinner({ label = 'Loading', rows = 4, cols = 4, variant = 'table', onRetry }: { label?: string; rows?: number; cols?: number; variant?: SkeletonVariant; onRetry?: () => void }) {
  const show = useAfter(PLACEHOLDER_DELAY_MS)
  return (
    <div className="flex flex-col gap-3 p-4" role="status" aria-busy="true" style={{ minHeight: skeletonHeight(variant, rows) + 32 }}>
      <span className="sr-only">{show ? label : ''}</span>
      {show && (
        <>
          <SlowHint onRetry={onRetry} />
          <SkeletonShape variant={variant} rows={rows} cols={cols} />
        </>
      )}
    </div>
  )
}

/**
 * Loading placeholder for a whole page: stat cards and tables in the raised card style, and a title bar only when it is
 * shown on its own (`title`); under a real PageHeader it would double the title. Same wait as Spinner.
 */
export function PageSkeleton({ cards = 4, blocks = 1, title = false, onRetry }: { cards?: number; blocks?: number; title?: boolean; onRetry?: () => void }) {
  const show = useAfter(PLACEHOLDER_DELAY_MS)
  return (
    <div className="flex flex-col gap-5" role="status" aria-busy="true" style={{ minHeight: (title ? 40 : 0) + (cards > 0 ? 120 : 0) + blocks * 270 }}>
      <span className="sr-only">{show ? 'Loading' : ''}</span>
      {show && (
        <>
          {title && <Skeleton className="h-7 w-56" />}
          <SlowHint onRetry={onRetry} />
          {cards > 0 && <SkeletonShape variant="stats" cols={cards} />}
          {Array.from({ length: blocks }, (_, i) => (
            <div key={i} className="flex flex-col gap-4 rounded-float bg-surface p-5 shadow-card">
              <Skeleton className="h-4 w-36" />
              <SkeletonShape variant="table" rows={5} cols={4} />
            </div>
          ))}
        </>
      )}
    </div>
  )
}

/**
 * The frame of a custom loading placeholder: it waits 200ms before showing its children (so a fast load never flashes),
 * reserves `minHeight` so nothing jumps, and says "Loading" once to screen readers. Put SkeletonShape or Skeleton blocks
 * inside it.
 */
export function LoadingRegion({ children, label = 'Loading', minHeight, className }: { children: ReactNode; label?: string; minHeight?: number; className?: string }) {
  const show = useAfter(PLACEHOLDER_DELAY_MS)
  return (
    <div role="status" aria-busy="true" className={className} style={{ minHeight }}>
      <span className="sr-only">{show ? label : ''}</span>
      {show && children}
    </div>
  )
}

/**
 * Old data kept on screen while the next month, tab or filter loads (`placeholderData: keepPreviousData`): dimmed a little
 * and marked busy, so the page does not jump to a skeleton and back. It lays its children out like the page does.
 */
const refreshGaps = { 0: 'gap-0', 2: 'gap-2', 3: 'gap-3', 4: 'gap-4', 5: 'gap-5', 6: 'gap-6', 8: 'gap-8' } as const

export function Refreshing({ active, children, gap = 6, className }: { active: boolean; children: ReactNode; /** The space between the children, in steps of 4px, as on `Stack`. Default 6 (24px). */ gap?: keyof typeof refreshGaps; className?: string }) {
  return (
    <div aria-busy={active || undefined} className={cx(className ?? `flex flex-col ${refreshGaps[gap]}`, 'transition-opacity duration-200', active && 'pointer-events-none opacity-60')}>
      {children}
    </div>
  )
}

/** What a query gives the screen: enough for loading, error and empty to be decided in one place. */
interface QueryLike<T> {
  data: T | undefined
  isLoading: boolean
  error: Error | null
  refetch: () => unknown
  isPlaceholderData?: boolean
}

/**
 * The state of a save, as a line of text: a spinning ring while it saves, a drawn check when it is done. Each state
 * fades in over the last, so the change reads as one thing finishing. Put it where the person is looking (a save bar,
 * the footer of a form); the parent decides when it goes away. Announced politely by the region it sits in.
 */
export function SaveLine({ kind, children }: { kind: 'saving' | 'saved'; children: ReactNode }) {
  return (
    <span key={kind} className={cx('fade-only inline-flex items-center gap-2 py-1 pr-2', kind === 'saving' ? 'text-subtle' : 'text-ok')}>
      {kind === 'saving' ? (
        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
      ) : (
        <Check className="check-draw size-3.5" strokeWidth={2.4} aria-hidden />
      )}
      {children}
    </span>
  )
}

/**
 * One place that decides what a data screen shows, in the order loading, error, empty, data. `skeleton` is what shows
 * while there is no data yet (it keeps its own short wait). A failed first load shows the error with a retry. While the
 * old data is kept on screen during a month or tab change (`placeholderData: keepPreviousData`), it is dimmed a little
 * and marked busy instead of being replaced by a skeleton.
 */
export function QueryBoundary<T>({ query, skeleton, errorTitle = 'Couldn’t load this', isEmpty, empty, children }: {
  query: QueryLike<T>
  skeleton: ReactNode
  errorTitle?: ReactNode
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  children: (data: T) => ReactNode
}) {
  const { data } = query
  if (data === undefined) {
    if (query.error) return <ErrorState compact title={errorTitle} details={query.error.message} onRetry={() => void query.refetch()} />
    return <>{skeleton}</>
  }
  if (isEmpty?.(data)) return <>{empty}</>
  return (
    <div aria-busy={query.isPlaceholderData || undefined} className={cx('transition-opacity duration-200', query.isPlaceholderData && 'opacity-60')}>
      {children(data)}
    </div>
  )
}

type StateTone = 'accent' | 'ok' | 'gray' | 'warn' | 'bad'

const stateTones: Record<StateTone, { tile: string; ink: string }> = {
  accent: { tile: 'bg-accent-soft', ink: 'text-accent' },
  ok: { tile: 'bg-ok-soft', ink: 'text-ok' },
  gray: { tile: 'bg-tonal', ink: 'text-ink-2' },
  warn: { tile: 'bg-warn-soft', ink: 'text-warn' },
  bad: { tile: 'bg-bad-soft', ink: 'text-bad' },
}

/** The small picture of a state: a tilted tinted card behind a white card with the icon, and two dots. Decoration only. */
function StateArt({ icon: Icon, tone, small }: { icon: LucideIcon; tone: StateTone; small: boolean }) {
  const t = stateTones[tone]
  const w = small ? 84 : 112
  const h = small ? 63 : 84
  return (
    <span aria-hidden className={cx('relative mb-2 block flex-none', t.ink)} style={{ width: w, height: h }}>
      <span className={cx('absolute -rotate-6 rounded-float', t.tile)} style={{ inset: `${Math.round(h * 0.12)}px ${Math.round(w * 0.16)}px 0 0` }} />
      <span className="absolute grid place-items-center rounded-float bg-surface shadow-menu ring-1 ring-ink/10" style={{ inset: `0 0 ${Math.round(h * 0.1)}px ${Math.round(w * 0.18)}px` }}>
        <Icon className={small ? 'size-6' : 'size-7'} strokeWidth={1.6} />
      </span>
      <span className="absolute rounded-full bg-current opacity-35" style={{ width: 8, height: 8, right: 2, top: 2 }} />
      <span className="absolute rounded-full bg-current opacity-35" style={{ width: 5, height: 5, left: 6, bottom: 6 }} />
    </span>
  )
}

interface EmptyProps {
  /** What is missing: "No invoices yet", "No people match these filters". Sentence case, no full stop. */
  title: ReactNode
  /** Why, or what to do next, in a short line. */
  children?: ReactNode
  icon?: LucideIcon
  /** The one main action ("New order", "Clear filters"). */
  action?: ReactNode
  /** A plain link under the action ("How billing works"). */
  link?: ReactNode
  /** The tint: accent for first use, ok for "all done", gray for a filter that matches nothing or no access. */
  tone?: StateTone
  /** Smaller picture and less space, for a table or a side panel. */
  compact?: boolean
  /** The message appears after an action (a filter): it is announced once, politely. */
  live?: boolean
}

/**
 * The empty state: a small picture, a title that says what is missing, one line that says why or what next, then one
 * action and at most one link. Four reasons use four messages: first use, a filter that matches nothing, nothing left
 * to do, and no access. In a table the toolbar and header row stay and this takes the body.
 */
export function Empty({ title, children, icon, action, link, tone = 'accent', compact = false, live = false }: EmptyProps) {
  return (
    <div role={live ? 'status' : undefined} className={cx('flex flex-col items-center gap-1.5 text-center', compact ? 'px-6 py-8' : 'px-6 py-12')}>
      <StateArt icon={icon ?? Inbox} tone={tone} small={compact} />
      <h3 className={cx('text-balance font-semibold tracking-tight', compact ? 'text-base' : 'text-lg')}>{title}</h3>
      {children && <p className="max-w-sm text-balance text-sm text-muted">{children}</p>}
      {(action || link) && <div className="mt-3 flex flex-col items-center gap-2.5">{action}{link}</div>}
    </div>
  )
}

interface ErrorStateProps {
  /** What failed: "Couldn't load the invoices". */
  title: ReactNode
  /** What is safe and what to do, in a short line. */
  children?: ReactNode
  onRetry?: () => void
  retryLabel?: string
  /** A second action, such as a way home. */
  actions?: ReactNode
  /** Technical detail (an id, a status). Kept behind "Details". */
  details?: string
  /** A small muted code above the title ("404"). */
  code?: string
  icon?: LucideIcon
  tone?: 'bad' | 'warn'
  compact?: boolean
  /** A whole page: the title is the page's heading and takes focus. */
  page?: boolean
}

/**
 * A failure, in the same shape as Empty: red (or amber) picture, what failed and what is safe, then Try again.
 * Inside a card it takes the card body and the rest of the page keeps working; as a whole page (not found, a crash) it
 * is the page. It is announced at once (role alert), and technical detail stays behind "Details".
 */
export function ErrorState({ title, children, onRetry, retryLabel = 'Try again', actions, details, code, icon, tone = 'bad', compact = false, page = false }: ErrorStateProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (page) heading.current?.focus() }, [page])
  const Heading = page ? 'h1' : 'h3'
  return (
    <div role="alert" className={cx('flex flex-col items-center gap-1.5 text-center', compact ? 'px-6 py-8' : 'px-6 py-12')}>
      <StateArt icon={icon ?? CloudOff} tone={tone} small={compact} />
      {code && <span className="tabular text-xs font-semibold tracking-wider text-subtle">{code}</span>}
      <Heading ref={heading} tabIndex={page ? -1 : undefined} className={cx('text-balance font-semibold tracking-tight outline-none', page ? 'text-xl' : compact ? 'text-base' : 'text-lg')}>{title}</Heading>
      {children && <p className="max-w-sm text-balance text-sm text-muted">{children}</p>}
      {(onRetry || actions) && (
        <div className="mt-3 flex flex-col items-center gap-2.5">
          {onRetry && <Button onClick={onRetry}><RefreshCw className="size-4" aria-hidden />{retryLabel}</Button>}
          {actions}
        </div>
      )}
      {details && (
        <details className="mt-2 text-left text-xs text-subtle">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 font-medium text-ink-2 [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-3.5 transition-transform in-[details[open]]:rotate-90" aria-hidden />Details
          </summary>
          <code className="mt-1.5 block select-all rounded-control bg-panel px-2.5 py-2 font-mono text-xs text-ink-2 ring-1 ring-ink/10">{details}</code>
        </details>
      )}
    </div>
  )
}

interface FileInputProps {
  /** File types the picker offers, as for an input's `accept` (for example ".xlsx"). */
  accept?: string
  file: File | null
  onChange: (file: File | null) => void
  disabled?: boolean
}

const fileSize = (bytes: number): string => (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

/**
 * File chooser drawn as a drop area: click it or drop a file on it. Once a file is chosen it shows the name and size
 * with a button to remove it. A dropped file of another type than `accept` is ignored.
 */
export function FileInput({ accept, file, onChange, disabled }: FileInputProps) {
  const input = useRef<HTMLInputElement>(null)
  const chooseButton = useRef<HTMLButtonElement>(null)
  const [over, setOver] = useState(false)
  const [rejected, setRejected] = useState<string | null>(null)
  const types = (accept ?? '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
  const allowed = (f: File) => types.length === 0 || types.some((t) => (t.startsWith('.') ? f.name.toLowerCase().endsWith(t) : f.type === t))
  const choose = (f: File | null | undefined) => {
    if (!f) return
    if (!allowed(f)) {
      setRejected(`${f.name} is not a ${types.join(' or ')} file`)
      return
    }
    setRejected(null)
    onChange(f)
  }
  const remove = () => {
    onChange(null)
    setRejected(null)
    if (input.current) input.current.value = ''
    // The file panel unmounts; keep keyboard focus on the chooser that replaces it
    requestAnimationFrame(() => chooseButton.current?.focus())
  }
  // Drops work on both the empty area and the chosen file, and never while disabled
  const drop = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault()
      if (!disabled) setOver(true)
    },
    // Leaving for a child element (the icon or the text) is not leaving the drop area
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      setOver(false)
      if (!disabled) choose(e.dataTransfer.files?.[0])
    },
  }

  return (
    <div className="flex flex-col gap-1.5">
      {file ? (
        <div {...drop} className={cx('flex items-center gap-3 rounded-control border bg-surface px-3 py-2.5 transition-colors', over ? 'border-accent bg-accent-soft/40' : 'border-line')}>
          <span className="grid size-9 flex-none place-items-center rounded-control bg-ok-soft text-ok"><FileSpreadsheet className="size-4.5" aria-hidden /></span>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm font-medium text-ink">{file.name}</span>
            <span className="text-xs text-subtle">{fileSize(file.size)}</span>
          </span>
          <Button size="sm" variant="ghost" disabled={disabled} onClick={() => input.current?.click()}>Change</Button>
          <button type="button" disabled={disabled} aria-label="Remove the file" onClick={remove} className="grid size-8 cursor-pointer place-items-center rounded-control text-subtle hover:bg-line-soft hover:text-ink disabled:cursor-not-allowed">
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          ref={chooseButton}
          type="button"
          disabled={disabled}
          onClick={() => input.current?.click()}
          {...drop}
          className={cx(
            'flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-control border border-dashed px-4 py-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
            over ? 'border-accent bg-accent-soft/40' : 'border-line-strong bg-panel/60 hover:border-accent/60 hover:bg-accent-soft/20',
          )}
        >
          <span className="grid size-9 place-items-center rounded-full bg-surface text-accent shadow-pill"><Upload className="size-4" aria-hidden /></span>
          <span className="text-sm font-medium text-ink"><span className="text-accent">Choose a file</span> or drag it here</span>
          {accept && <span className="text-xs text-subtle">{types.join(', ')}</span>}
        </button>
      )}
      {rejected && <span role="alert" className="text-xs text-bad">{rejected}</span>}
      <input ref={input} type="file" accept={accept} className="hidden" tabIndex={-1} aria-hidden onChange={(e) => choose(e.target.files?.[0])} />
    </div>
  )
}

/** Colors offered by ColorInput, and used for data series; any other #RRGGBB can still be typed. */
export const PRESET_COLORS = ['#4F46E5', '#2563EB', '#0284C7', '#0D9488', '#16A34A', '#65A30D', '#D97706', '#EA580C', '#DC2626', '#DB2777', '#9333EA', '#475569'] as const

interface ColorInputProps {
  label: string
  /** #RRGGBB */
  value: string
  onChange: (color: string) => void
  hint?: ReactNode
}

/**
 * Color field in the app's style instead of the browser's color picker: a row of preset swatches and a hex field
 * for any other color. A typed value is applied once it is a full #RRGGBB.
 */
export function ColorInput({ label, value, onChange, hint }: ColorInputProps) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  const current = value.toUpperCase()
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
      <span>{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESET_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={current === c}
            title={c}
            onClick={() => onChange(c)}
            className={cx('grid size-6 cursor-pointer place-items-center rounded-full transition-transform hover:scale-110', current === c && 'ring-2 ring-offset-2 ring-offset-surface')}
            style={{ background: c, ...(current === c ? { ['--tw-ring-color' as string]: c } : {}) }}
          >
            {current === c && <Check className="size-3.5 text-on-fixed" strokeWidth={3} aria-hidden />}
          </button>
        ))}
        <span className="ml-1 flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface pl-2 pr-1 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15">
          <span className="size-4 flex-none rounded-chip" style={{ background: /^#[0-9a-f]{6}$/i.test(text) ? text : value }} aria-hidden />
          <input
            aria-label={`${label} (hex)`}
            value={text}
            maxLength={7}
            spellCheck={false}
            onChange={(e) => {
              const next = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`
              setText(next)
              if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next.toUpperCase())
            }}
            onBlur={() => setText(value)}
            className="w-[4.5rem] bg-transparent font-mono text-xs font-normal uppercase text-ink outline-none"
          />
        </span>
      </div>
      {hint && <span className="text-xs font-normal text-subtle">{hint}</span>}
    </div>
  )
}

interface CollapseProps {
  open: boolean
  children: ReactNode
  className?: string
}

/**
 * Shows or hides its content by sliding its height and fading it, both ways. The content stays mounted; while closed
 * it is inert, so it cannot be focused or read out.
 */
export function Collapse({ open, children, className }: CollapseProps) {
  return (
    <div
      inert={!open}
      className={cx(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        className,
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

const HTTP_WORDS: Record<string, string> = {
  'bad request': 'Some details are missing or not valid. Check the form and try again.',
  unauthorized: 'You need to sign in again.',
  forbidden: 'You do not have permission to do this.',
  'not found': 'That could not be found. It may have been removed.',
  'internal server error': 'Something went wrong on our side. Try again in a moment.',
}

export function ErrorText({ error }: { error?: Error | null }) {
  if (!error) return null
  return <Notice tone="bad" compact alert>{HTTP_WORDS[error.message.trim().toLowerCase()] ?? error.message}</Notice>
}

export function Kbd({ children }: { children?: ReactNode }) {
  return <kbd className="rounded-chip border border-line bg-surface px-1.5 font-sans text-xs text-subtle">{children}</kbd>
}

/** Dialog. `dismissable` false: only the buttons close it (Escape and clicks outside are ignored). */
interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children?: ReactNode
  footer?: ReactNode
  width?: number
  dismissable?: boolean
}

export function Modal({ open, title, onClose, children, footer, width = 520, dismissable = true }: ModalProps) {
  const presence = usePresence(open)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      // Escape that a list or picker inside already used (closing itself) does not also close the dialog
      if (e.key === 'Escape' && dismissable && !e.defaultPrevented) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, dismissable])
  if (!presence.mounted) return null
  // Rendered on <body> so it sits above page content and other floating cards whatever their stacking context
  return createPortal(
    // Closes on a mousedown on the backdrop itself. Mousedowns inside are not stopped, so the outside-click listeners
    // of lists and pickers in the dialog still see them.
    <div
      className="overlay-in fixed inset-0 z-50 grid place-items-center bg-scrim/25 p-4 backdrop-blur-[2px]"
      data-closing={presence.closing || undefined}
      onMouseDown={(e) => dismissable && e.target === e.currentTarget && onClose()}
    >
      <div
        data-closing={presence.closing || undefined}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dialog-in flex max-h-[90vh] w-full flex-col overflow-hidden rounded-control bg-surface shadow-dialog ring-1 ring-hairline"
        style={{ maxWidth: width }}
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="cursor-pointer rounded-chip p-1 text-subtle hover:bg-line-soft">
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-3">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line-soft bg-panel px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}


export interface TableColumn {
  label?: ReactNode
  align?: 'left' | 'right'
  /** The column's width: a number is pixels, a string any CSS length such as `50%`. With `fixed`, the widths set the layout. */
  width?: number | string
  className?: string
  /** A column with a key sorts the table when its heading is clicked (the table needs {@code sort} and {@code onSort}). */
  sortKey?: string
}

interface SortableThProps {
  label: ReactNode
  col: string
  sort: { col: string; dir: 1 | -1 } | null
  onSort: (col: string) => void
  className?: string
  style?: CSSProperties
  right?: boolean
}

/** A column heading that sorts the table when clicked; the arrow shows the current sort. */
export function SortableTh({ label, col, sort, onSort, className, style, right }: SortableThProps) {
  const on = sort?.col === col
  return (
    <th scope="col" aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} className={cx('h-10 px-2 font-medium', className)} style={style}>
      <button type="button" aria-label={typeof label === 'string' ? `Sort by ${label}` : undefined} onClick={() => onSort(col)} className={cx('group/th inline-flex h-10 cursor-pointer items-center gap-1 rounded-chip hover:text-ink', right && 'flex-row-reverse', on && 'text-ink')}>
        {label}
        <ArrowDown className={cx('size-3 transition-[transform,opacity] duration-200 motion-reduce:transition-none', on ? 'opacity-100' : 'opacity-0 group-hover/th:opacity-60', on && sort.dir === 1 && 'rotate-180')} aria-hidden />
      </button>
    </th>
  )
}

/**
 * The foot of a list that loads lazily (see useLazyRows): "Showing 100 of 509" and a "Load 50 more" button, the same as the
 * data table's. The element is also what the page watches to load more as the end comes near. Nothing shows while the
 * list is no longer than one step.
 */
export function LazyFooter({ shown, total, step, more, sentinel }: { shown: number; total: number; step: number; more: () => void; sentinel: (el: HTMLElement | null) => void }) {
  if (total <= step) return null
  const left = total - shown
  return (
    <div ref={sentinel} className="flex items-center justify-between gap-3 border-t border-line-soft px-4 py-2.5 text-xs text-subtle sm:px-5">
      <span aria-live="polite">Showing <span key={shown} className="cycle-in inline-block font-medium tabular-nums text-ink-2">{shown.toLocaleString()}</span> of {total.toLocaleString()}</span>
      {left > 0 ? <Button size="sm" variant="ghost" onClick={more}><ArrowDown className="size-3.5" aria-hidden />Load {Math.min(step, left)} more</Button> : <span>End of the list</span>}
    </div>
  )
}

/**
 * A table of rows. `lazy` (a number of rows) loads a long list lazily: that many rows first, as many more each time the
 * end comes near, and a footer with the count and a "Load more" button. The rows are the children, as an array.
 * `fixed` sizes the columns by the widths of their headings (`className`), not by what the cells hold, so a long value
 * does not widen its column. The page scrolls: the headings stick to the top of the window, and a
 * table wider than its card scrolls sideways (SideScrollArea).
 */
/** A heading of a table on the page: it sticks to the top of the window, under the app's header. */
const TABLE_HEAD = 'sticky top-[var(--header-h,0px)] z-20 bg-panel'

/** The totals row: medium weight on the panel color, stuck above the bottom of the window. */
const TABLE_FOOT = 'font-medium [&>tr]:border-0 [&>tr>*]:sticky [&>tr>*]:bottom-[var(--table-foot,0px)] [&>tr>*]:z-20 [&>tr>*]:bg-panel [&>tr>*]:shadow-[inset_0_1px_0_var(--color-line)]'

/** The first cell of each row stays in place while the table scrolls sideways, and draws an edge once it has moved. */
const TABLE_PINNED = [
  '[&_tr>*:first-child]:translate-x-[var(--sx,0px)] [&_tr>*:first-child]:group-data-[scrolled]/side:shadow-[inset_-1px_0_0_var(--color-line)]',
  '[&>tbody>tr>*:first-child]:relative [&>tbody>tr>*:first-child]:z-10 [&>tbody>tr>*:first-child]:bg-surface',
  '[&>thead>tr>*:first-child]:z-30',
].join(' ')

export function Table({ columns, children, minWidth = 640, sort = null, onSort, lazy, fixed, footer, totals, pinFirst = false, highlight = true }: {
  columns: readonly TableColumn[]
  children?: ReactNode
  minWidth?: number
  sort?: { col: string; dir: 1 | -1 } | null
  onSort?: (col: string) => void
  lazy?: number
  fixed?: boolean
  /** What sticks to the bottom of the window under the table while it is in view: its Pagination. */
  footer?: ReactNode
  /** A row of totals (a `Tr`) at the foot of the table. It sticks to the bottom of the window while the table is in view. */
  totals?: ReactNode
  /** Keeps the first column in place while the rest of a wide table scrolls sideways, with an edge once it has moved. */
  pinFirst?: boolean
  /** Marks the row under the pointer. Turn it off for a table that is read, not acted on, such as a list of props. */
  highlight?: boolean
}) {
  // One highlight glides to the row under the pointer; it is laid behind the cells, so the rows need no hover color
  const hl = useRowHighlight('tbody > tr')
  const all = lazy ? Children.toArray(children) : null
  const step = lazy ?? 50
  const loader = useLazyRows(all?.length ?? 0, step, String(all?.length ?? 0))
  return (
    <>
    <SideScrollArea footer={footer} contentRef={hl.wrap} contentProps={highlight ? { className: 'relative', onMouseOver: hl.over, onMouseLeave: hl.leave } : { className: 'relative' }}>
      {highlight && <span ref={hl.bar} aria-hidden className={cx(ROW_BAR, 'z-0 bg-accent-soft/50')}><span className="absolute inset-y-0 left-0 w-0.5 bg-accent" /></span>}
      <table className={cx('relative z-10 w-full border-collapse', fixed && 'table-fixed', pinFirst && TABLE_PINNED)} style={{ minWidth }}>
        <thead>
          <tr className="bg-panel text-left text-xs text-muted">
            {columns.map((c, i) => c.sortKey && onSort ? (
              <SortableTh key={i} label={c.label} col={c.sortKey} sort={sort} onSort={onSort} right={c.align === 'right'} style={c.width !== undefined ? { width: c.width } : undefined} className={cx(TABLE_HEAD, 'first:pl-4 last:pr-4', c.align === 'right' && 'text-right', c.className)} />
            ) : (
              <th key={i} scope="col" style={c.width !== undefined ? { width: c.width } : undefined} className={cx(TABLE_HEAD, 'h-10 px-2 font-medium first:pl-4 last:pr-4', c.align === 'right' && 'text-right', c.className)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{all ? all.slice(0, loader.count) : children}</tbody>
        {totals && <tfoot className={TABLE_FOOT}>{totals}</tfoot>}
      </table>
    </SideScrollArea>
    {all && <LazyFooter shown={loader.count} total={all.length} step={step} more={loader.more} sentinel={loader.sentinel} />}
    </>
  )
}

interface CellProps {
  /** `right` for numbers and amounts, so their digits line up. */
  align?: 'left' | 'center' | 'right'
  /** A number: right-aligned in digits of equal width. */
  numeric?: boolean
}

const cellAligns = { left: 'text-left', center: 'text-center', right: 'text-right' } as const

const cellClass = ({ align, numeric }: CellProps) => cx('h-12 px-2 first:pl-4 last:pr-4', (align || numeric) && cellAligns[align ?? 'right'], numeric && 'tabular-nums')

/** A cell of a table row. Style what it holds with `Text`, `Badge` or `Person`. */
export const Td = ({ align, numeric, className, children, ...props }: CellProps & TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cx('tabular', cellClass({ align, numeric }), className)} {...props}>
    {children}
  </td>
)

/** The heading cell of a row: the name the other cells of the row describe, such as a person in a table by month. */
export const Th = ({ align = 'left', numeric, className, children, ...props }: CellProps & ThHTMLAttributes<HTMLTableCellElement>) => (
  <th scope="row" className={cx(cellClass({ align, numeric }), 'font-medium', className)} {...props}>
    {children}
  </th>
)

export const Tr = ({ className, children, ...props }: HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cx('row-in border-b border-line-soft last:border-0', className)} {...props}>
    {children}
  </tr>
)

/**
 * The pages to offer as buttons: the first, the last and two on each side of the current one, with null for a gap
 * ("1 … 4 5 6 7 8 … 20"). A gap of one page shows that page instead.
 */
export function pageItems(page: number, pages: number): (number | null)[] {
  const shown = new Set([1, pages])
  for (let p = page - 2; p <= page + 2; p++) if (p >= 1 && p <= pages) shown.add(p)
  const sorted = [...shown].sort((a, b) => a - b)
  const out: (number | null)[] = []
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1]
    if (prev !== undefined && p - prev === 2) out.push(prev + 1)
    else if (prev !== undefined && p - prev > 2) out.push(null)
    out.push(p)
  })
  return out
}

/**
 * The footer of a paged table: which rows show ("51–100 of 470 rows"), the rows per page, and the pages: previous,
 * the page numbers (the first, the last and two on each side of the current one) and next. `page` counts from 1. Nothing
 * shows when the list fits on the smallest page size.
 */
export function Pagination({ page, pageSize, total, onPage, sizes, onPageSize, noun = 'rows' }: {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  sizes?: readonly number[]
  onPageSize?: (size: number) => void
  /** What the rows are, for the count ("of 470 people"). */
  noun?: string
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= Math.min(pageSize, ...(sizes ?? []))) return null
  const current = Math.min(page, pages)
  const first = (current - 1) * pageSize + 1
  const last = Math.min(current * pageSize, total)
  const item = 'grid h-8 min-w-8 place-items-center rounded-control px-2 text-sm tabular transition-colors duration-150 motion-reduce:transition-none'
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line-soft px-4 py-2.5 text-sm text-muted sm:px-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="tabular" aria-live="polite"><span className="font-medium text-ink-2">{first.toLocaleString()}–{last.toLocaleString()}</span> of {total.toLocaleString()} {noun}</span>
        {sizes && onPageSize && (
          <label className="flex items-center gap-2">
            Per page
            <Select aria-label="Rows per page" className="h-8! w-20 text-sm" value={String(pageSize)} onChange={(e) => onPageSize(Number(e.target.value))}>
              {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          </label>
        )}
      </div>
      <span className="flex items-center gap-1">
        <IconButton label="Previous page" size="sm" disabled={current <= 1} onClick={() => onPage(current - 1)}><ChevronLeft className="size-4" /></IconButton>
        {pageItems(current, pages).map((p, i) => p === null ? (
          <span key={`gap${i}`} className="grid h-8 min-w-6 place-items-center text-subtle" aria-hidden>…</span>
        ) : (
          <button
            key={p}
            type="button"
            aria-label={`Page ${p}`}
            aria-current={p === current ? 'page' : undefined}
            onClick={() => onPage(p)}
            className={cx(item, p === current ? 'bg-accent-soft font-semibold text-accent-ink' : 'cursor-pointer text-ink-2 hover:bg-line-soft hover:text-ink')}
          >
            {p}
          </button>
        ))}
        <IconButton label="Next page" size="sm" disabled={current >= pages} onClick={() => onPage(current + 1)}><ChevronRight className="size-4" /></IconButton>
      </span>
    </nav>
  )
}
