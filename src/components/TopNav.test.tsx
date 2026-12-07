import { fireEvent, screen, within } from '@testing-library/react'
import { CalendarDays, LayoutDashboard, Settings } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import type { NavItem } from './nav'
import TopNav from './TopNav'

const items: NavItem[] = [
  { to: '/', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, badge: { count: 3, label: '3 events today' } },
  { to: '/settings', label: 'Settings', icon: Settings, account: true },
]

const renderNav = (path = '/', onSearch?: () => void) =>
  renderWithProviders(<TopNav brand={{ name: 'Acme', detail: 'Northwind' }} items={items} path={path} user={{ name: 'Ada Lovelace', email: 'ada@example.com' }} onSearch={onSearch} />)

describe('TopNav', () => {
  it('lists the main pages in the header and marks the current one', () => {
    renderNav('/calendar/2026-11')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/', '/calendar'])
    expect(within(nav).getByRole('link', { name: /Calendar/ })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: /Overview/ })).not.toHaveAttribute('aria-current')
  })

  it('marks an item with `end` only on its own path', () => {
    renderNav('/')
    expect(screen.getByRole('link', { name: /Overview/ })).toHaveAttribute('aria-current', 'page')
  })

  it('keeps items marked `account` in the account menu', () => {
    renderNav()

    expect(within(screen.getByRole('navigation', { name: 'Main' })).queryByText('Settings')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Account: Ada Lovelace' }))
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
  })

  it('shows the badge count with what it counts', () => {
    renderNav()
    expect(screen.getByTitle('3 events today')).toHaveTextContent('3')
  })

  it('opens the search, and has no search button without onSearch', () => {
    const onSearch = vi.fn()
    const { unmount } = renderNav('/', onSearch)
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSearch).toHaveBeenCalledOnce()
    unmount()

    renderNav('/')
    expect(screen.queryByRole('button', { name: 'Search' })).not.toBeInTheDocument()
  })

  it('links the brand home', () => {
    renderNav()
    expect(screen.getByRole('link', { name: 'Acme home' })).toHaveAttribute('href', '/')
  })

  it('holds only the brand, search and account without pages, with a menu button for phones', () => {
    const onMenu = vi.fn()
    renderWithProviders(<TopNav brand={{ name: 'Acme' }} items={[]} path="/" user={{ name: 'Ada Lovelace' }} onSearch={() => undefined} search="field" variant="full" onMenu={onMenu} />)

    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(onMenu).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Search' })).toHaveTextContent('Search or jump to…')
  })

  it('puts the pages on a row of their own with pagesBelow', () => {
    renderWithProviders(<TopNav brand={{ name: 'Acme' }} items={items} path="/" pagesBelow variant="full" />)

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.parentElement?.firstElementChild).not.toBe(nav)
    expect(within(nav).getAllByRole('link')).toHaveLength(2)
  })
})
