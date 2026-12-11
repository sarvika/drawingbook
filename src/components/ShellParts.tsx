import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronsUpDown, LogOut, Search, type LucideIcon } from 'lucide-react'
import { Avatar, Kbd, cx } from './ui'
import ThemeSwitch from './ThemeSwitch'
import { usePresence } from '../lib/motion'
import { useTheme } from '../lib/theme'
import { isMac, shortcut } from '../lib/keys'
import { Link } from '../lib/routing'

/*
 * The parts the header navigation and the sidebar have in common. Both frames use these, so the brand, the search
 * button and the account menu look and behave the same wherever a person sees them.
 */

export interface BrandProps {
  /** The product name. */
  name: string
  /** A second line under the name, such as the organization. */
  detail?: string
  /** The mark beside the name; by default the first letter of the name on the primary color. */
  logo?: ReactNode
  /** Where the brand links to. */
  to?: string
  /** When the words show beside the logo: always, from the lg breakpoint, or never. */
  text?: 'always' | 'lg' | 'never'
}

/** The default mark: the first letter of the name on a rounded square. */
export function BrandMark({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cx('grid size-7 flex-none place-items-center rounded-item bg-primary text-sm font-semibold text-on-primary', className)} aria-hidden>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

/** Logo with the product name and a detail line; the link goes home. `text` says when the words show beside the logo. */
export function Brand({ name, detail, logo, to = '/', text = 'always' }: BrandProps) {
  return (
    <Link to={to} className="flex min-w-0 flex-none items-center gap-2.5 rounded-control text-ink no-underline" aria-label={`${name} home`}>
      {logo ?? <BrandMark name={name} />}
      {text !== 'never' && (
        <span className={cx('min-w-0 flex-col leading-tight', text === 'lg' ? 'hidden lg:flex' : 'flex')}>
          <span className="text-base font-semibold">{name}</span>
          {detail && <span className="truncate text-xs text-subtle">{detail}</span>}
        </span>
      )}
    </Link>
  )
}

/**
 * Opens the command palette. `full` fills its container (sidebar), `icon` is the icon alone (narrow sidebar),
 * `responsive` is the icon on small screens and the wide field from the lg breakpoint (header), and `field` is a
 * search field as wide as its container allows (up to 36rem), the icon alone on a phone (a header built around search).
 */
export function SearchButton({ onClick, layout, placeholder = 'Search' }: { onClick: () => void; layout: 'full' | 'icon' | 'responsive' | 'field'; placeholder?: string }) {
  const wide = layout !== 'icon'
  const lgOnly = layout === 'responsive' ? 'hidden lg:inline' : layout === 'field' ? 'hidden sm:inline' : undefined
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Search (${shortcut('mod', 'k')})`}
      aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
      aria-label="Search"
      className={cx(
        'flex h-8 flex-none cursor-pointer items-center gap-2 rounded-control bg-hover text-sm text-subtle transition-colors hover:text-ink focus-visible:bg-surface',
        layout === 'full' && 'w-full px-2.5',
        layout === 'icon' && 'w-9 justify-center',
        layout === 'responsive' && 'w-8 justify-center lg:w-52 lg:justify-start lg:px-2.5',
        layout === 'field' && 'h-9 w-9 justify-center sm:w-full sm:max-w-xl sm:justify-start sm:px-3',
      )}
    >
      <Search className="size-4" strokeWidth={1.6} aria-hidden />
      {wide && (
        <>
          <span className={cx('flex-1 truncate text-left', lgOnly)}>{placeholder}</span>
          <span className={lgOnly}><Kbd>{shortcut('mod', 'k')}</Kbd></span>
        </>
      )}
    </button>
  )
}

/**
 * The name of a menu icon next to it, for the icon-only sidebar. It is drawn on the page body, so the scrolling menu
 * cannot clip it, and it shows for the mouse and for the keyboard. `enabled` is false while the sidebar shows its words.
 */
export function RailTip({ label, hint, enabled, children }: { label: string; hint?: string; enabled: boolean; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const show = () => {
    if (!enabled) return
    const r = ref.current?.getBoundingClientRect()
    if (r) setPos({ top: r.top + r.height / 2, left: r.right + 10 })
  }
  const hide = () => setPos(null)
  useEffect(() => { if (!enabled) setPos(null) }, [enabled])
  return (
    <span ref={ref} className="relative block" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {pos && createPortal(
        <span
          role="tooltip"
          style={{ top: pos.top, left: pos.left }}
          className="fade-in pointer-events-none fixed z-50 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-control bg-tooltip px-2.5 py-1 text-xs font-medium text-on-tooltip shadow-menu ring-1 ring-hairline"
        >
          {label}
          {hint && <span className="rounded-chip bg-on-tooltip/15 px-1 text-xs text-on-tooltip/70">{hint}</span>}
        </span>,
        document.body,
      )}
    </span>
  )
}

/** The signed-in person, as the account menu shows them. */
export interface AccountUser {
  name: string
  email?: string
  /** A line under the name, such as a role. */
  detail?: string
  /** A photo address; the initials show until it loads. */
  photo?: string | null
}

/** A row of the account menu: a link or an action. */
export interface AccountItem {
  label: string
  icon?: LucideIcon
  to?: string
  onSelect?: () => void
}

export interface AccountMenuProps {
  user: AccountUser
  /** Rows between the person and the appearance switch: a profile page, settings. */
  items?: readonly AccountItem[]
  /** `bar` opens below the header; `sidebar` opens above the footer (to the side when the sidebar is narrow). */
  placement: 'bar' | 'sidebar'
  /** The sidebar in its icon-only width. */
  narrow?: boolean
  /** Signing out: an address to open, or an action. Without either, the row is left out. */
  signOut?: string | (() => void)
}

/** Where the account menu sits on the screen, from the edges of the window. */
type MenuSpot = { top?: number; bottom?: number; left?: number; right?: number }

/**
 * Who is signed in, with a menu: the given rows, the light and dark switch, and Sign out. The menu is drawn on the page
 * body, so a container that hides its overflow (the sidebar, a card) cannot clip it.
 */
export function AccountMenu({ user, items = [], placement, narrow = false, signOut }: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const [spot, setSpot] = useState<MenuSpot | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const sidebar = placement === 'sidebar'

  // Below the button in the header bar, above it in the side menu, and to its right in the narrow side menu
  const place = useCallback(() => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    if (!sidebar) setSpot({ top: r.bottom + 8, right: window.innerWidth - r.right })
    else if (narrow) setSpot({ bottom: window.innerHeight - r.bottom, left: r.right + 12 })
    else setSpot({ bottom: window.innerHeight - r.top + 6, left: r.left })
  }, [sidebar, narrow])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (!ref.current?.contains(target) && !menu.current?.contains(target)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])
  const { theme } = useTheme()
  const menuPresence = usePresence(open)

  // The menu is at the end of the body, so Tab is moved by hand: from the button into the menu, and from the menu's
  // first row back to the button. Tab past its last row closes it and goes on to what follows the button.
  const menuTargets = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])
  const onButtonKey = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || e.shiftKey || !open) return
    const first = menuTargets()[0]
    if (!first) return
    e.preventDefault()
    first.focus()
  }
  const onMenuKey = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab') return
    const targets = menuTargets()
    if (e.shiftKey && document.activeElement === targets[0]) {
      e.preventDefault()
      button.current?.focus()
    } else if (!e.shiftKey && document.activeElement === targets[targets.length - 1]) {
      setOpen(false)
      button.current?.focus()
    }
  }
  const rowClass = 'flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-left text-base text-ink-2 no-underline transition-colors hover:bg-hover hover:text-ink'
  const row = (item: AccountItem) => {
    const body = (
      <>
        {item.icon && <item.icon className="size-4 text-icon" strokeWidth={1.6} aria-hidden />}
        {item.label}
      </>
    )
    const select = () => {
      setOpen(false)
      item.onSelect?.()
    }
    return item.to
      ? <Link key={item.label} to={item.to} className={rowClass} onClick={select}>{body}</Link>
      : <button key={item.label} type="button" className={rowClass} onClick={select}>{body}</button>
  }

  return (
    <div ref={ref} className={cx('relative', sidebar ? 'min-w-0' : 'flex-none')}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account: ${user.name}`}
        title={sidebar && narrow ? user.name : undefined}
        className={
          sidebar
            ? cx('flex cursor-pointer items-center gap-2.5 rounded-item p-2 text-left transition-colors hover:bg-hover', narrow ? 'justify-center' : 'w-full')
            : 'flex h-9 cursor-pointer items-center gap-2 rounded-pill pl-1 pr-2 transition-colors hover:bg-hover'
        }
      >
        <Avatar name={user.name} size={28} src={user.photo} />
        {sidebar && !narrow && (
          <>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="truncate text-sm font-medium">{user.name}</span>
              {user.detail && <span className="truncate text-xs text-subtle">{user.detail}</span>}
            </span>
            <ChevronsUpDown className="size-3.5 flex-none text-icon" aria-hidden />
          </>
        )}
        {!sidebar && (
          <>
            <span className="hidden max-w-36 truncate text-sm font-medium xl:inline">{user.name}</span>
            <ChevronDown className={cx('hidden size-3.5 text-icon transition-transform sm:block', open && 'rotate-180')} aria-hidden />
          </>
        )}
      </button>
      {menuPresence.mounted && createPortal(
        <div
          ref={menu}
          id={menuId}
          data-closing={menuPresence.closing || undefined}
          onKeyDown={onMenuKey}
          style={spot ?? { visibility: 'hidden' }}
          className="menu-in fixed z-50 w-64 overflow-hidden rounded-item bg-surface p-1.5 shadow-raised ring-1 ring-ink/10"
        >
          <div className="flex items-center gap-2.5 border-b border-line-soft px-2.5 pb-2.5 pt-2">
            <Avatar name={user.name} size={40} src={user.photo} />
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-semibold">{user.name}</span>
              {user.email && <span className="truncate text-xs text-subtle">{user.email}</span>}
              {user.detail && <span className="mt-0.5 truncate text-xs text-subtle">{user.detail}</span>}
            </div>
          </div>
          <div className="mt-1 flex flex-col">
            {items.map(row)}
            {items.length > 0 && <div className="mx-1 my-1 h-px bg-line-soft" aria-hidden />}
            <div className="flex h-12 items-center justify-between gap-2 px-2.5">
              <span className="flex flex-col leading-tight">
                <span className="text-base text-ink-2">Appearance</span>
                <span className="text-xs text-subtle" aria-hidden>{theme === 'dark' ? 'Dark' : 'Light'}</span>
              </span>
              <ThemeSwitch />
            </div>
            {signOut && (
              <>
                <div className="mx-1 my-1 h-px bg-line-soft" aria-hidden />
                {typeof signOut === 'string'
                  ? <a href={signOut} className={rowClass}><LogOut className="size-4 text-icon" strokeWidth={1.6} aria-hidden />Sign out</a>
                  : <button type="button" className={rowClass} onClick={() => { setOpen(false); signOut() }}><LogOut className="size-4 text-icon" strokeWidth={1.6} aria-hidden />Sign out</button>}
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
