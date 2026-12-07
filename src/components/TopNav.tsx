import { cx } from './ui'
import { isActiveItem, type NavItem } from './nav'
import { AccountMenu, Brand, SearchButton, type AccountItem, type AccountUser, type BrandProps } from './ShellParts'
import { Link } from '../lib/routing'

export interface TopNavProps {
  brand: BrandProps
  items: readonly NavItem[]
  /** The current path, with its query; it marks the current page. */
  path: string
  user?: AccountUser
  /** Rows of the account menu; items marked `account` are added after them. */
  accountItems?: readonly AccountItem[]
  signOut?: string | (() => void)
  /** Opens the command palette; without it the search button is left out. */
  onSearch?: () => void
}

/**
 * Header navigation for apps with a few pages: the pages sit in a floating bar instead of a side menu, so the content
 * gets the full width. Items marked `account` (pages used rarely) are in the account menu. The brand, search and
 * account parts are shared with the side menu.
 */
export default function TopNav({ brand, items, path, user, accountItems = [], signOut, onSearch }: TopNavProps) {
  const main = items.filter((item) => !item.account)
  const account: AccountItem[] = [...accountItems, ...items.filter((item) => item.account).map((item) => ({ label: item.label, icon: item.icon, to: item.to }))]
  return (
    // The strip behind the bar is canvas, so a page scrolling under the header never shows between the bar and the edge
    <header className="sticky top-0 z-20 bg-canvas/60 px-2 pb-1 pt-2 backdrop-blur-md md:px-8">
      <div className="flex h-[52px] w-full items-center gap-2 rounded-float bg-surface px-3 shadow-float sm:gap-3 md:gap-6 md:px-5">
        <Brand {...brand} text="lg" />

        <nav aria-label="Main" className="flex min-w-0 flex-1 items-center sm:gap-1">
          {main.map((item) => {
            const active = isActiveItem(item, path)
            const count = item.badge?.count ?? 0
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'relative flex h-[52px] flex-none items-center gap-1.5 px-1.5 text-base font-medium no-underline transition-colors sm:gap-2 sm:px-3',
                  active ? 'text-accent-ink' : 'text-ink-2 hover:text-ink',
                )}
              >
                <item.icon className={cx('hidden size-4 flex-none sm:block', active ? 'text-accent' : 'text-icon')} strokeWidth={1.6} aria-hidden />
                <span className="sm:hidden">{item.shortLabel ?? item.label}</span>
                <span className="hidden sm:inline">{item.label}</span>
                {count > 0 && (
                  <span title={item.badge?.label} className="tabular rounded-full bg-warn-soft px-1.5 text-xs font-semibold text-warn">
                    {count}
                  </span>
                )}
                {active && <span className="absolute inset-x-1.5 bottom-1.5 h-0.5 rounded-full bg-accent sm:inset-x-3" aria-hidden />}
              </Link>
            )
          })}
        </nav>

        {onSearch && <SearchButton onClick={onSearch} layout="responsive" />}

        {user && <AccountMenu user={user} items={account} placement="bar" signOut={signOut} />}
      </div>
    </header>
  )
}
