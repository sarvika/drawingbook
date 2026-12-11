import type { ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { cx } from './ui'
import { isActiveItem, type NavItem } from './nav'
import { AccountMenu, Brand, SearchButton, type AccountItem, type AccountUser, type BrandProps } from './ShellParts'
import { Link } from '../lib/routing'

export interface TopNavProps {
  brand: BrandProps
  /** The pages in the bar. Without any, the bar holds the brand, search and account only (a side menu has the pages). */
  items: readonly NavItem[]
  /** The current path, with its query; it marks the current page. */
  path: string
  user?: AccountUser
  /** Rows of the account menu; items marked `account` are added after them. */
  accountItems?: readonly AccountItem[]
  signOut?: string | (() => void)
  /** Opens the command palette; without it the search button is left out. */
  onSearch?: () => void
  /** `floating`: a rounded bar with a margin around it. `full`: a bar across the whole width, on the top edge. */
  variant?: 'floating' | 'full'
  /** `button`: a small search button that widens from the lg breakpoint. `field`: a wide search field in the middle. */
  search?: 'button' | 'field'
  /** The pages go on a second row under the brand, search and account, for an app with more pages than fit beside them. */
  pagesBelow?: boolean
  /** Opens a menu of the pages on a phone: a menu button shows before the brand below the md breakpoint. */
  onMenu?: () => void
  /** The menu that `onMenu` opens is open. */
  menuOpen?: boolean
  /** More controls before the account, such as a theme switch. */
  actions?: ReactNode
}

/**
 * Header navigation: the brand, the pages, search and the account in a bar at the top, so the content gets the full
 * width. Items marked `account` (pages used rarely) are in the account menu. The brand, search and account parts are
 * shared with the side menu. `variant`, `search` and `pagesBelow` give the forms of the bar.
 */
export default function TopNav({ brand, items, path, user, accountItems = [], signOut, onSearch, variant = 'floating', search = 'button', pagesBelow = false, onMenu, menuOpen = false, actions }: TopNavProps) {
  const main = items.filter((item) => !item.account)
  const account: AccountItem[] = [...accountItems, ...items.filter((item) => item.account).map((item) => ({ label: item.label, icon: item.icon, to: item.to }))]
  const full = variant === 'full'
  const inline = main.length > 0 && !pagesBelow
  const searchPart = onSearch && (
    search === 'field' ? (
      <div className={cx('flex min-w-0 justify-end sm:justify-center', inline ? 'sm:w-64 lg:w-80' : 'flex-1')}>
        <SearchButton onClick={onSearch} layout="field" placeholder="Search or jump to…" />
      </div>
    ) : (
      <SearchButton onClick={onSearch} layout="responsive" />
    )
  )
  return (
    <header
      className={cx(
        'sticky top-0 z-30',
        // The strip behind the floating bar is canvas, so a page scrolling under it never shows between the bar and the edge
        full ? 'bg-surface/90 shadow-[0_1px_0_var(--color-line)] backdrop-blur-md' : 'bg-canvas/60 px-2 pb-1 pt-2 backdrop-blur-md md:px-8',
      )}
    >
      <div className={cx('flex w-full flex-col', !full && 'rounded-float bg-surface shadow-float')}>
        <div className={cx('flex w-full items-center gap-2 px-3 sm:gap-3 md:gap-6', full ? 'h-14 md:px-6' : 'h-[52px] md:px-5')}>
          {onMenu && (
            <button
              type="button"
              onClick={onMenu}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="-ml-1 grid size-10 flex-none cursor-pointer place-items-center rounded-control text-ink-2 md:hidden"
            >
              <Menu className="size-5" strokeWidth={1.6} aria-hidden />
            </button>
          )}
          <Brand {...brand} text={inline ? 'lg' : 'always'} />

          {inline ? <PageLinks items={main} path={path} className="flex-1" /> : search !== 'field' && <span className="flex-1" />}

          {searchPart}

          {actions && <div className="flex flex-none items-center gap-1">{actions}</div>}

          {user && <AccountMenu user={user} items={account} placement="bar" signOut={signOut} />}
        </div>
        {pagesBelow && main.length > 0 && <PageLinks items={main} path={path} row className={cx('h-11 border-t border-line-soft', full ? 'px-3 md:px-6' : 'px-2 md:px-4')} />}
      </div>
    </header>
  )
}

/** The pages as links, the current one underlined. They scroll sideways when they do not fit. */
function PageLinks({ items, path, row = false, className }: { items: readonly NavItem[]; path: string; row?: boolean; className?: string }) {
  return (
    <nav aria-label="Main" className={cx('flex min-w-0 items-stretch self-stretch overflow-x-auto [scrollbar-width:none] sm:gap-1', className)}>
      {items.map((item) => {
        const active = isActiveItem(item, path)
        const count = item.badge?.count ?? 0
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'relative flex flex-none items-center gap-1.5 px-1.5 font-medium no-underline transition-colors sm:gap-2 sm:px-3',
              row ? 'text-sm' : 'text-base',
              active ? 'text-accent-ink' : 'text-ink-2 hover:text-ink',
            )}
          >
            {item.icon && <item.icon className={cx('hidden size-4 flex-none sm:block', active ? 'text-accent' : 'text-icon')} strokeWidth={1.6} aria-hidden />}
            <span className="sm:hidden">{item.shortLabel ?? item.label}</span>
            <span className="hidden sm:inline">{item.label}</span>
            {count > 0 && (
              <span title={item.badge?.label} className="tabular rounded-pill bg-warn-soft px-1.5 text-xs font-semibold text-warn">
                {count}
              </span>
            )}
            {active && <span className={cx('absolute inset-x-1.5 h-0.5 rounded-full bg-accent sm:inset-x-3', row ? 'bottom-0' : 'bottom-1.5')} aria-hidden />}
          </Link>
        )
      })}
    </nav>
  )
}
