import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { cx, Collapse } from './ui'
import CommandPalette, { type CommandGroup } from './CommandPalette'
import ShortcutsDialog, { EVERYWHERE, useGlobalShortcuts, type GoToTarget } from './ShortcutsDialog'
import { AccountMenu, Brand, BrandMark, RailTip, SearchButton, type AccountItem, type AccountUser, type BrandProps } from './ShellParts'
import TopNav from './TopNav'
import { isActiveItem, navPages, type NavItem, type NavSection } from './nav'
import { isMod, keyLabels, shortcut } from '../lib/keys'
import { Link } from '../lib/routing'

export interface AppShellProps {
  brand: BrandProps
  sections: readonly NavSection[]
  /** The current path with its query: it marks the current page, closes the phone menu and unfolds its section. */
  path: string
  user?: AccountUser
  accountItems?: readonly AccountItem[]
  signOut?: string | (() => void)
  /** More groups for the command palette, after the pages. */
  commands?: readonly CommandGroup[]
  /** The palette's placeholder. */
  searchPlaceholder?: string
  /** Pages that G and a letter opens, by letter. */
  goTo?: Readonly<Record<string, GoToTarget>>
  /** With this many pages or fewer the pages sit in a header bar instead of a side menu. 0 always uses the side menu. */
  topNavMaxItems?: number
  /** Where the folded state of the menu and its sections is kept in localStorage. */
  storageKey?: string
  children: ReactNode
}

const read = <T,>(key: string, fallback: T, valid: (v: unknown) => v is T): T => {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    const value: unknown = JSON.parse(raw)
    return valid(value) ? value : fallback
  } catch {
    return fallback
  }
}

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable; the state is not remembered
  }
}

const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean'
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string')

/**
 * The frame of an app: a side menu (folding to icons with ⌘B, a drawer on phones) or, with a few pages, a header bar;
 * the command palette (⌘K), the account menu and the keyboard shortcuts list. The page goes in `children`.
 */
export default function AppShell({
  brand,
  sections,
  path,
  user,
  accountItems,
  signOut,
  commands = [],
  searchPlaceholder = 'Search pages…',
  goTo,
  topNavMaxItems = 4,
  storageKey = 'drawingbook.shell',
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(() => read(`${storageKey}.collapsed`, false, isBoolean))
  const [folded, setFolded] = useState(() => read(`${storageKey}.folded`, [] as string[], isStrings))
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false) // navigation drawer on small screens
  useGlobalShortcuts(goTo)
  const narrow = collapsed && !menuOpen
  useEffect(() => setMenuOpen(false), [path])
  useEffect(() => write(`${storageKey}.collapsed`, collapsed), [storageKey, collapsed])
  useEffect(() => write(`${storageKey}.folded`, folded), [storageKey, folded])

  // Pages, not groups: a group of the side menu is not a page of the header navigation
  const pages = navPages(sections.flatMap((s) => s.items)).filter((item) => !item.hidden)
  const top = topNavMaxItems > 0 && pages.length <= topNavMaxItems

  // ⌘B (Ctrl+B elsewhere) folds the side menu, except while typing (there it is bold)
  useEffect(() => {
    if (top) return
    const onKey = (e: KeyboardEvent) => {
      if (!isMod(e) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'b') return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable=true]')) return
      e.preventDefault()
      setCollapsed((c) => !c)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [top])

  // Opening a page unfolds its section; the person can fold it again while on the page
  useEffect(() => {
    const current = sections.filter((s) => s.items.some((item) => !item.hidden && isActiveItem(item, path))).map((s) => s.heading)
    setFolded((f) => (f.some((h) => current.includes(h)) ? f.filter((h) => !current.includes(h)) : f))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])

  const paletteGroups = useMemo<CommandGroup[]>(
    () => [
      { heading: 'Pages', items: navPages(sections.flatMap((s) => s.items)).map((i) => ({ id: i.to, label: i.label, icon: i.icon, to: i.to })) },
      ...commands,
    ],
    [sections, commands],
  )
  const keys = useMemo(
    () => ({
      ...EVERYWHERE,
      rows: [
        ...EVERYWHERE.rows.slice(0, 2),
        { keys: keyLabels('mod', 'k'), what: 'Search and jump to a page' },
        ...(top ? [] : [{ keys: keyLabels('mod', 'b'), what: 'Fold the menu' }]),
        ...EVERYWHERE.rows.slice(2),
      ],
    }),
    [top],
  )
  const overlays = (
    <>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} groups={paletteGroups} placeholder={searchPlaceholder} label={`Search ${brand.name}`} />
      <ShortcutsDialog groups={[keys]} resetKey={path} />
    </>
  )

  if (top) {
    return (
      <div className="flex min-h-full flex-col">
        <TopNav brand={brand} items={pages} path={path} user={user} accountItems={accountItems} signOut={signOut} onSearch={() => setPaletteOpen(true)} />
        {/* Sticky panels inside the page start below the sticky header (the floating bar and its margins: 4rem) */}
        <main key={path.split('?')[0]} className="page-in flex w-full flex-col gap-6 px-4 pb-12 pt-5 [--header-h:4rem] [--sticky-top:5rem] md:px-8">
          {children}
        </main>
        {overlays}
      </div>
    )
  }

  const toggleSection = (heading: string) => setFolded((f) => (f.includes(heading) ? f.filter((h) => h !== heading) : [...f, heading]))

  return (
    <div className="flex min-h-full">
      {/* The menu is a card floating on the canvas. On a phone it is a drawer, drawn the same way. */}
      <aside
        className={cx(
          'flex-none transition-[width] duration-200 md:sticky md:top-0 md:z-30 md:block md:h-screen md:p-2.5 md:pr-0',
          menuOpen ? 'fixed inset-y-0 left-0 z-40 block w-[308px] p-2' : 'hidden',
          narrow ? 'md:w-[74px]' : 'md:w-[250px]',
        )}
      >
        <div className="flex h-full flex-col rounded-float bg-sidebar shadow-float">
          <div className={cx('flex items-center pt-3.5', narrow ? 'justify-center' : 'justify-between px-3 pl-4')}>
            <Brand {...brand} text={narrow ? 'never' : 'always'} />
            {!narrow && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title={`Collapse the menu (${shortcut('mod', 'b')})`}
                aria-label="Collapse the menu"
                className="hidden size-8 cursor-pointer place-items-center rounded-control text-icon transition-colors hover:bg-hover hover:text-ink md:grid"
              >
                <PanelLeftClose className="size-4" strokeWidth={1.6} aria-hidden />
              </button>
            )}
          </div>

          <div className={cx('flex flex-col items-center gap-1.5 pt-2.5', narrow ? 'px-2' : 'px-3')}>
            {narrow && (
              <RailTip label="Expand the menu" hint={shortcut('mod', 'b')} enabled>
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  aria-label="Expand the menu"
                  className="grid size-9 cursor-pointer place-items-center rounded-control text-icon transition-colors hover:bg-hover hover:text-ink"
                >
                  <PanelLeftOpen className="size-4" strokeWidth={1.6} aria-hidden />
                </button>
              </RailTip>
            )}
            <SearchButton onClick={() => setPaletteOpen(true)} layout={narrow ? 'icon' : 'full'} />
          </div>

          <nav aria-label="Main" className={cx('fade-bottom mt-1.5 flex flex-1 flex-col gap-3.5 overflow-y-auto pb-4 pt-2', narrow ? 'px-2' : 'px-3')}>
            {sections.map((section) => {
              const visible = section.items.filter((item) => !item.hidden)
              const open = !folded.includes(section.heading)
              if (visible.length === 0) return null
              return (
                <div key={section.heading} className="flex flex-col gap-px">
                  {narrow ? (
                    <span className="mx-2 mb-1 border-t border-line-soft" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSection(section.heading)}
                      aria-expanded={open}
                      className="group flex cursor-pointer items-center gap-1 rounded-control px-3 pb-1 text-left text-xs font-medium text-subtle transition-colors hover:text-ink"
                    >
                      {section.heading}
                      <ChevronDown className={cx('size-3 opacity-50 transition-transform', !open && '-rotate-90')} aria-hidden />
                    </button>
                  )}
                  <Collapse open={narrow || open}>
                    <div className="flex flex-col gap-px">
                      {visible.map((item) => (
                        item.children ? (
                          <NavGroup key={item.label} item={item} narrow={narrow} path={path} />
                        ) : (
                          <NavLeaf key={item.to} item={item} narrow={narrow} active={isActiveItem(item, path)} />
                        )
                      ))}
                    </div>
                  </Collapse>
                </div>
              )
            })}
          </nav>

          {user && (
            <div className="border-t border-line-soft p-2">
              <AccountMenu user={user} items={accountItems} placement="sidebar" narrow={narrow} signOut={signOut} />
            </div>
          )}
        </div>
      </aside>
      {menuOpen && <div className="fixed inset-0 z-30 bg-scrim/35 md:hidden" onClick={() => setMenuOpen(false)} aria-hidden />}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Floating bar for small screens, where the side menu is hidden */}
        <div className="sticky top-0 z-20 bg-canvas/60 px-2 pb-1 pt-2 backdrop-blur-md md:hidden">
          <div className="flex h-12 items-center justify-between rounded-float bg-surface px-3 shadow-float">
            <span className="flex items-center gap-2 font-semibold">
              <button type="button" onClick={() => setMenuOpen(true)} className="-ml-2 grid size-10 cursor-pointer place-items-center rounded-control text-ink-2" aria-label="Open menu" aria-expanded={menuOpen}>
                <Menu className="size-5" strokeWidth={1.6} />
              </button>
              {brand.logo ?? <BrandMark name={brand.name} className="size-6" />}
              {brand.name}
            </span>
            <button type="button" onClick={() => setPaletteOpen(true)} className="grid size-10 cursor-pointer place-items-center rounded-control text-subtle" aria-label="Search">
              <Search className="size-5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
        {/* --header-h: height of the sticky header above the page (the phone bar and its margins; none beside the side menu) */}
        <main key={path.split('?')[0]} className="page-in flex w-full flex-col gap-6 px-4 pb-12 pt-5 [--header-h:3.75rem] md:px-8 md:pt-7 md:[--header-h:0px]">
          {children}
        </main>
      </div>
      {overlays}
    </div>
  )
}

interface NavLeafProps {
  item: NavItem
  narrow: boolean
  active: boolean
  /** Indented under a group. */
  nested?: boolean
}

/**
 * One link of the side menu. The selected one has an accent tint, a short bar and an accent icon (three cues, none of them
 * color alone); hover is a plain gray tint, so the two are never mistaken for each other.
 */
function NavLeaf({ item, narrow, active, nested }: NavLeafProps) {
  const count = item.badge?.count ?? 0
  return (
    <RailTip label={item.label} enabled={narrow}>
      <Link
        to={item.to}
        aria-current={active ? 'page' : undefined}
        aria-label={narrow ? (count > 0 ? `${item.label}, ${item.badge?.label}` : item.label) : undefined}
        className={cx(
          'relative flex items-center rounded-item no-underline transition-colors max-md:h-11',
          narrow ? 'h-[34px] justify-center' : nested ? 'min-h-7 gap-3 py-0.5 pl-3 pr-2.5 text-sm' : 'min-h-[34px] gap-3 px-3 py-1 text-base',
          active ? 'bg-accent-soft font-medium text-accent-ink' : 'text-ink-2 hover:bg-hover hover:text-ink',
        )}
      >
        {active && !narrow && !nested && <span className="absolute left-1.5 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-accent" aria-hidden />}
        <item.icon className={cx('size-4 flex-none', active ? 'text-accent' : 'text-icon')} strokeWidth={1.6} aria-hidden />
        {!narrow && <span className="flex-1 leading-tight">{item.label}</span>}
        {count > 0 && (
          <span
            title={item.badge?.label}
            className={cx(narrow ? 'absolute right-1.5 top-1 size-2 rounded-full bg-warn ring-2 ring-surface' : 'tabular rounded-full bg-warn-soft px-1.5 text-xs font-semibold text-warn')}
          >
            {!narrow && count}
          </span>
        )}
      </Link>
    </RailTip>
  )
}

interface NavGroupProps {
  item: NavItem
  narrow: boolean
  path: string
}

/** A collapsible group of links. It is open while one of its pages is current, and the person can open or close it. */
function NavGroup({ item, narrow, path }: NavGroupProps) {
  const active = isActiveItem(item, path)
  const [open, setOpen] = useState(active)
  useEffect(() => {
    if (active) setOpen(true)
  }, [active])
  const children = navPages([item])
  // The narrow side menu has icons only, so the group's pages are listed as icons
  if (narrow) {
    return <>{children.map((c) => <NavLeaf key={c.to} item={c} narrow active={isActiveItem(c, path)} />)}</>
  }

  return (
    <div className="flex flex-col gap-px">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cx(
          'flex h-[34px] cursor-pointer items-center gap-3 rounded-item px-3 text-base transition-colors hover:bg-hover max-md:h-11',
          active ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink',
        )}
      >
        <item.icon className={cx('size-4 flex-none', active ? 'text-accent' : 'text-icon')} strokeWidth={1.6} aria-hidden />
        <span className="flex-1 truncate text-left">{item.label}</span>
        <ChevronDown className={cx('size-3.5 flex-none text-icon transition-transform', !open && '-rotate-90')} aria-hidden />
      </button>
      <Collapse open={open}>
        {/* A thin guide line shows that the pages belong to the group above */}
        <div className="relative my-0.5 ml-[19px] flex flex-col gap-px pl-1.5 before:absolute before:inset-y-0.5 before:left-0 before:w-px before:bg-line">
          {children.map((c) => <NavLeaf key={c.to} item={c} narrow={false} nested active={isActiveItem(c, path)} />)}
        </div>
      </Collapse>
    </div>
  )
}
