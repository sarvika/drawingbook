import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, Dot, Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { cx, Collapse } from './ui'
import CommandPalette, { type CommandGroup } from './CommandPalette'
import ShortcutsDialog, { EVERYWHERE, useGlobalShortcuts, type GoToTarget } from './ShortcutsDialog'
import { AccountMenu, Brand, BrandMark, RailTip, SearchButton, type AccountItem, type AccountUser, type BrandProps } from './ShellParts'
import TopNav from './TopNav'
import FramelessShell, { useShellBackground } from './FramelessShell'
import { isActiveItem, navPages, type NavItem, type NavSection } from './nav'
import { isMod, keyLabels, shortcut } from '../lib/keys'
import { Link } from '../lib/routing'

/**
 * The frame of the app. `auto` is `side`, or `header` when there are `topNavMaxItems` pages or fewer.
 * - `side`: a side menu as a card floating on the canvas.
 * - `side-docked`: a side menu on the left edge, full height, with a line between it and the page.
 * - `header`: the pages in a rounded bar floating at the top.
 * - `header-full`: the pages in a bar across the whole width, on the top edge.
 * - `header-side`: a bar across the top with the brand, a search field and the account; the pages in a side menu under it.
 * - `header-search`: a bar across the top with the brand, a wide search field and the account; the pages on a row under it.
 * - `frameless`: no menu and no bar; the brand at the top left, `actions` and the account at the top right. The pages are
 *   still in the command palette (⌘K). For a page of the app shown without the frame, such as onboarding. Pages outside
 *   the app, such as sign-in, use FramelessShell.
 */
export type ShellLayout = 'auto' | 'side' | 'side-docked' | 'header' | 'header-full' | 'header-side' | 'header-search' | 'frameless'

/**
 * The page background behind the frame. It is set as `data-background` on <html>, so a page can also set it in its HTML
 * to have it from the first paint.
 * - `glow`: two soft washes at the top, purple in the middle and blue at the left.
 * - `plain`: the canvas color only.
 * - `wash`: one even band across the top, fading out by 520px.
 * - `dots`: a dot grid that fades out down the page.
 * - `grid`: a line grid that fades out down the page.
 * - A CustomShellBackground: an image or gradient of the app's own.
 */
export type ShellBackground = ShellBackgroundPreset | CustomShellBackground

/** The built-in page backgrounds. See ShellBackground. */
export type ShellBackgroundPreset = 'glow' | 'plain' | 'wash' | 'dots' | 'grid'

/**
 * A page background of the app's own: an image, a gradient or several layers. It is drawn on the canvas, fixed to the
 * window, and set as `data-background="custom"` on <html> with the values in `--shell-bg-*` properties.
 */
export interface CustomShellBackground {
  /** A CSS `background-image` value: `url(…)`, a gradient, or several layers separated by commas. */
  image: string
  /** The `background-image` in the dark theme. Default `image`. */
  darkImage?: string
  /** The CSS `background-size`. Default `cover`. */
  size?: string
  /** The CSS `background-position`. Default `center`. */
  position?: string
  /** The CSS `background-repeat`. Default `no-repeat`. */
  repeat?: string
}

/**
 * How wide the page is, inside the frame:
 * - `fluid`: the page fills the space beside the menu or under the header bar.
 * - `fixed`: at most 1280px, centered. For pages that mix text, tables and code.
 * - `narrow`: at most 960px, centered. For reading, settings and forms.
 */
export type ShellWidth = 'fluid' | 'fixed' | 'narrow'

/** The page's maximum width for each width mode, not counting the frame's padding (16px a side, 32px from md). */
export const SHELL_WIDTHS: Record<ShellWidth, number | null> = { fluid: null, fixed: 1280, narrow: 960 }

const widthClass: Record<ShellWidth, string> = {
  fluid: '',
  fixed: 'mx-auto max-w-[calc(1280px+2rem)] md:max-w-[calc(1280px+4rem)]',
  narrow: 'mx-auto max-w-[calc(960px+2rem)] md:max-w-[calc(960px+4rem)]',
}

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
  /** Called when the palette opens or closes, such as to load its groups on first open. */
  onSearchOpenChange?: (open: boolean) => void
  /** Called on every change of the text typed in the palette. See CommandPalette. */
  onSearchChange?: (search: string) => void
  /** The palette is loading results. */
  searchLoading?: boolean
  /** Pages that G and a letter opens, by letter. */
  goTo?: Readonly<Record<string, GoToTarget>>
  /** The frame: a side menu, a header bar, or both. See ShellLayout. */
  layout?: ShellLayout
  /** The page background behind the frame. See ShellBackground. */
  background?: ShellBackground
  /** How wide the page is. Default `fluid`. See ShellWidth. */
  width?: ShellWidth
  /** With `layout` auto: with this many pages or fewer the pages sit in a header bar instead of a side menu. 0 always uses the side menu. */
  topNavMaxItems?: number
  /** Where the folded state of the menu and its sections is kept in localStorage. */
  storageKey?: string
  /** More controls at the right end of the header bar, before the account, such as a theme switch. Header and frameless layouts only. */
  actions?: ReactNode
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
 * The frame of an app: a side menu (folding to icons with ⌘B, a drawer on phones), a header bar, or a header bar over a
 * side menu (`layout`); the command palette (⌘K), the account menu and the keyboard shortcuts list. The page goes in
 * `children`.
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
  onSearchOpenChange,
  onSearchChange,
  searchLoading,
  goTo,
  layout: layoutProp = 'auto',
  background = 'glow',
  width = 'fluid',
  topNavMaxItems = 4,
  storageKey = 'drawingbook.shell',
  actions,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(() => read(`${storageKey}.collapsed`, false, isBoolean))
  const [folded, setFolded] = useState(() => read(`${storageKey}.folded`, [] as string[], isStrings))
  const [paletteOpen, setPaletteOpenState] = useState(false)
  const setPaletteOpen = useCallback(
    (open: boolean) => {
      setPaletteOpenState(open)
      onSearchOpenChange?.(open)
    },
    [onSearchOpenChange],
  )
  const [menuOpen, setMenuOpen] = useState(false) // navigation drawer on small screens
  useGlobalShortcuts(goTo)
  const narrow = collapsed && !menuOpen
  useEffect(() => setMenuOpen(false), [path])
  // Before paint, so a page does not show the glow first
  useShellBackground(background)
  useEffect(() => write(`${storageKey}.collapsed`, collapsed), [storageKey, collapsed])
  useEffect(() => write(`${storageKey}.folded`, folded), [storageKey, folded])

  // Pages, not groups: a group of the side menu is not a page of the header navigation
  const pages = navPages(sections.flatMap((s) => s.items)).filter((item) => !item.hidden)
  const layout: Exclude<ShellLayout, 'auto'> = layoutProp !== 'auto' ? layoutProp : topNavMaxItems > 0 && pages.length <= topNavMaxItems ? 'header' : 'side'
  // A side menu is on the page: ⌘B folds it
  const hasSide = layout === 'side' || layout === 'side-docked' || layout === 'header-side'

  // ⌘B (Ctrl+B elsewhere) folds the side menu, except while typing (there it is bold)
  useEffect(() => {
    if (!hasSide) return
    const onKey = (e: KeyboardEvent) => {
      if (!isMod(e) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'b') return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable=true]')) return
      e.preventDefault()
      setCollapsed((c) => !c)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hasSide])

  // Opening a page unfolds its section; the person can fold it again while on the page
  useEffect(() => {
    const current = sections.filter((s) => s.items.some((item) => !item.hidden && isActiveItem(item, path))).map((s) => s.heading)
    setFolded((f) => (f.some((h) => current.includes(h)) ? f.filter((h) => !current.includes(h)) : f))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])

  const paletteGroups = useMemo<CommandGroup[]>(
    () => [
      { heading: 'Pages', items: navPages(sections.flatMap((s) => s.items)).map((i) => ({ id: i.to, label: i.label, icon: i.icon, keywords: i.keywords, to: i.to })) },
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
        ...(hasSide ? [{ keys: keyLabels('mod', 'b'), what: 'Fold the menu' }] : []),
        ...EVERYWHERE.rows.slice(2),
      ],
    }),
    [hasSide],
  )
  const overlays = (
    <>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        groups={paletteGroups}
        placeholder={searchPlaceholder}
        label={`Search ${brand.name}`}
        onSearchChange={onSearchChange}
        loading={searchLoading}
      />
      <ShortcutsDialog groups={[keys]} resetKey={path} />
    </>
  )

  const openPalette = () => setPaletteOpen(true)
  const pageKey = path.split('?')[0]

  if (layout === 'frameless') {
    const corner = (actions || user) && (
      <>
        {actions}
        {user && <AccountMenu user={user} items={accountItems} placement="bar" signOut={signOut} />}
      </>
    )
    return (
      <>
        <FramelessShell brand={brand} background={background} width={width} align="top" actions={corner}>
          {children}
        </FramelessShell>
        {overlays}
      </>
    )
  }

  if (layout === 'header' || layout === 'header-full' || layout === 'header-search') {
    const full = layout !== 'header'
    // Sticky parts of the page start below the sticky header: the floating bar with its margins is 4rem, the full bar
    // 3.5rem, and the row of pages under it 2.75rem more
    const offsets = layout === 'header' ? '[--header-h:4rem] [--sticky-top:5rem]' : layout === 'header-full' ? '[--header-h:3.5rem] [--sticky-top:4.5rem]' : '[--header-h:6.25rem] [--sticky-top:7.25rem]'
    return (
      <div className="flex min-h-full flex-col">
        <TopNav
          brand={brand}
          items={pages}
          path={path}
          user={user}
          accountItems={accountItems}
          signOut={signOut}
          onSearch={openPalette}
          variant={full ? 'full' : 'floating'}
          search={layout === 'header-search' ? 'field' : 'button'}
          pagesBelow={layout === 'header-search'}
          actions={actions}
        />
        <main key={pageKey} className={cx('page-in flex w-full flex-col gap-6 px-4 pb-12 md:px-8', full ? 'pt-6' : 'pt-5', offsets, widthClass[width])}>
          {children}
        </main>
        {overlays}
      </div>
    )
  }

  const toggleSection = (heading: string) => setFolded((f) => (f.includes(heading) ? f.filter((h) => h !== heading) : [...f, heading]))
  const menu = (
    <SideMenu
      form={layout === 'side' ? 'floating' : layout === 'side-docked' ? 'docked' : 'under-header'}
      brand={brand}
      sections={sections}
      path={path}
      user={layout === 'header-side' ? undefined : user}
      accountItems={accountItems}
      signOut={signOut}
      narrow={narrow}
      drawer={menuOpen}
      folded={folded}
      onToggleSection={toggleSection}
      onCollapse={setCollapsed}
      onSearch={layout === 'header-side' ? undefined : openPalette}
    />
  )
  const backdrop = menuOpen && <div className="fixed inset-0 z-30 bg-scrim/35 md:hidden" onClick={() => setMenuOpen(false)} aria-hidden />

  if (layout === 'header-side') {
    return (
      <div className="flex min-h-full flex-col">
        <TopNav
          brand={brand}
          items={[]}
          path={path}
          user={user}
          accountItems={accountItems}
          signOut={signOut}
          onSearch={openPalette}
          variant="full"
          search="field"
          actions={actions}
          onMenu={() => setMenuOpen(true)}
          menuOpen={menuOpen}
        />
        <div className="flex flex-1">
          {menu}
          {backdrop}
          <main key={pageKey} className={cx('page-in flex w-full min-w-0 flex-1 flex-col gap-6 px-4 pb-12 pt-6 [--header-h:3.5rem] [--sticky-top:4.5rem] md:px-8', widthClass[width])}>
            {children}
          </main>
        </div>
        {overlays}
      </div>
    )
  }

  return (
    <div className="flex min-h-full">
      {menu}
      {backdrop}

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
            <button type="button" onClick={openPalette} className="grid size-10 cursor-pointer place-items-center rounded-control text-subtle" aria-label="Search">
              <Search className="size-5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
        {/* --header-h: height of the sticky header above the page (the phone bar and its margins; none beside the side menu) */}
        <main key={pageKey} className={cx('page-in flex w-full flex-col gap-6 px-4 pb-12 pt-5 [--header-h:3.75rem] md:px-8 md:pt-7 md:[--header-h:0px]', widthClass[width])}>
          {children}
        </main>
      </div>
      {overlays}
    </div>
  )
}

interface SideMenuProps {
  /** `floating`: a card on the canvas. `docked`: on the window edge, full height. `under-header`: docked under a full header bar, without the brand. */
  form: 'floating' | 'docked' | 'under-header'
  brand: BrandProps
  sections: readonly NavSection[]
  path: string
  /** The account menu at the foot; left out when the header has it. */
  user?: AccountUser
  accountItems?: readonly AccountItem[]
  signOut?: string | (() => void)
  narrow: boolean
  /** Open as a drawer on a phone. */
  drawer: boolean
  folded: readonly string[]
  onToggleSection: (heading: string) => void
  onCollapse: (collapsed: boolean) => void
  /** Opens the command palette; left out when the header has search. */
  onSearch?: () => void
}

/** The side menu: the brand, search, the sections of pages and the account, in one of three forms. */
function SideMenu({ form, brand, sections, path, user, accountItems, signOut, narrow, drawer, folded, onToggleSection, onCollapse, onSearch }: SideMenuProps) {
  const floating = form === 'floating'
  const underHeader = form === 'under-header'
  const collapseButton = (
    <button
      type="button"
      onClick={() => onCollapse(true)}
      title={`Collapse the menu (${shortcut('mod', 'b')})`}
      aria-label="Collapse the menu"
      className="hidden size-8 cursor-pointer place-items-center rounded-control text-icon transition-colors hover:bg-hover hover:text-ink md:grid"
    >
      <PanelLeftClose className="size-4" strokeWidth={1.6} aria-hidden />
    </button>
  )
  const expandButton = (
    <RailTip label="Expand the menu" hint={shortcut('mod', 'b')} enabled>
      <button
        type="button"
        onClick={() => onCollapse(false)}
        aria-label="Expand the menu"
        className="grid size-9 cursor-pointer place-items-center rounded-control text-icon transition-colors hover:bg-hover hover:text-ink"
      >
        <PanelLeftOpen className="size-4" strokeWidth={1.6} aria-hidden />
      </button>
    </RailTip>
  )
  return (
    <aside
      className={cx(
        'flex-none transition-[width] duration-200 md:z-30 md:block',
        // Under the header the menu starts below its 3.5rem and fills the rest of the window
        underHeader ? 'md:sticky md:top-14 md:h-[calc(100vh-3.5rem)]' : 'md:sticky md:top-0 md:h-screen',
        floating && 'md:p-2.5 md:pr-0',
        drawer ? cx('fixed inset-y-0 left-0 z-40 block w-[308px]', floating && 'p-2') : 'hidden',
        floating ? (narrow ? 'md:w-[74px]' : 'md:w-[250px]') : narrow ? 'md:w-16' : 'md:w-[240px]',
      )}
    >
      {/* The floating menu is a card on the canvas; the docked menus sit on the edge with a line beside the page. A drawer on a phone is drawn the same way. */}
      <div className={cx('flex h-full flex-col bg-sidebar', floating ? 'rounded-float shadow-float' : 'shadow-[1px_0_0_var(--color-line)]', drawer && !floating && 'shadow-float')}>
        {/* Under a header the brand is in the header, but the drawer on a phone covers it, so the drawer shows it again */}
        {(!underHeader || drawer) && (
          <div className={cx('flex items-center pt-3.5', narrow ? 'justify-center' : 'justify-between px-3 pl-4')}>
            <Brand {...brand} text={narrow ? 'never' : 'always'} />
            {!narrow && !underHeader && collapseButton}
          </div>
        )}

        {(onSearch || (narrow && !underHeader)) && (
          <div className={cx('flex flex-col items-center gap-1.5 pt-2.5', narrow ? 'px-2' : 'px-3')}>
            {narrow && !underHeader && expandButton}
            {onSearch && <SearchButton onClick={onSearch} layout={narrow ? 'icon' : 'full'} />}
          </div>
        )}

        <nav aria-label="Main" className={cx('fade-bottom flex flex-1 flex-col gap-3.5 overflow-y-auto pb-4', underHeader && !drawer ? 'pt-4' : 'mt-1.5 pt-2', narrow ? 'px-2' : 'px-3')}>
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
                    onClick={() => onToggleSection(section.heading)}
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

        {/* Under a header, the folding button is at the foot of the menu: the header has the brand */}
        {underHeader && (
          <div className={cx('hidden border-t border-line-soft p-2 md:flex', narrow ? 'justify-center' : 'justify-end')}>
            {narrow ? expandButton : collapseButton}
          </div>
        )}

        {user && (
          <div className="border-t border-line-soft p-2">
            <AccountMenu user={user} items={accountItems} placement="sidebar" narrow={narrow} signOut={signOut} />
          </div>
        )}
      </div>
    </aside>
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
  // The folded menu has icons only, so a page without one shows a dot
  const Icon = item.icon ?? (narrow ? Dot : undefined)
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
        {Icon && <Icon className={cx('size-4 flex-none', active ? 'text-accent' : 'text-icon')} strokeWidth={1.6} aria-hidden />}
        {!narrow && <span className="flex-1 leading-tight">{item.label}</span>}
        {count > 0 && (
          <span
            title={item.badge?.label}
            className={cx(narrow ? 'absolute right-1.5 top-1 size-2 rounded-full bg-warn ring-2 ring-surface' : 'tabular rounded-pill bg-warn-soft px-1.5 text-xs font-semibold text-warn')}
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
        {item.icon && <item.icon className={cx('size-4 flex-none', active ? 'text-accent' : 'text-icon')} strokeWidth={1.6} aria-hidden />}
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
