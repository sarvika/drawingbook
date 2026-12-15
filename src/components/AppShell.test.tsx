import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { BarChart3, Building2, LayoutDashboard, ListChecks, Settings, ShieldCheck, ShoppingCart, Undo2, Users } from 'lucide-react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setShortcutsOpen } from '../lib/shortcutHelp'
import { renderWithProviders } from '../test/render'
import AppShell, { type AppShellProps } from './AppShell'
import type { NavSection } from './nav'

const few: NavSection[] = [
  {
    heading: 'Work',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/tasks', label: 'Tasks', icon: ListChecks, badge: { count: 3, label: '3 due today' } },
    ],
  },
]

const many: NavSection[] = [
  {
    heading: 'Work',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/tasks', label: 'Tasks', icon: ListChecks, badge: { count: 3, label: '3 due today' } },
    ],
  },
  { heading: 'Reports', items: [{ to: '/reports', label: 'Reports', icon: BarChart3 }] },
  {
    heading: 'Orders',
    items: [
      {
        to: '/orders',
        label: 'Orders',
        icon: ShoppingCart,
        children: [
          { to: '/orders', label: 'All orders', icon: ShoppingCart, end: true },
          { to: '/orders/returns', label: 'Returns', icon: Undo2 },
        ],
      },
    ],
  },
  {
    heading: 'Workspace',
    items: [
      { to: '/workspace/people', label: 'Team', icon: Building2, children: [{ to: '/workspace/people', label: 'People', icon: Users }] },
      { to: '/workspace/permissions', label: 'Permissions', icon: ShieldCheck },
      { to: '/workspace/settings', label: 'Settings', icon: Settings },
    ],
  },
]

function renderShell(path = '/', props: Partial<AppShellProps> = {}) {
  return renderWithProviders(
    <AppShell brand={{ name: 'Acme', detail: 'Northwind' }} sections={many} path={path} user={{ name: 'Ada Lovelace', email: 'ada@example.com' }} {...props}>
      <p>Page content</p>
    </AppShell>,
  )
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  act(() => setShortcutsOpen(false))
})

describe('AppShell with a few pages', () => {
  it('puts the pages in the header and the page under it', () => {
    renderShell('/tasks', { sections: few })

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/', '/tasks'])
    expect(screen.getByText('Page content')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Collapse the menu' })).not.toBeInTheDocument()
  })

  it('fills the width by default and caps it in the fixed and narrow modes', () => {
    const { unmount } = renderShell('/', { sections: few })
    expect(screen.getByRole('main').className).not.toMatch(/max-w/)
    unmount()
    renderShell('/', { sections: few, width: 'narrow' })
    expect(screen.getByRole('main')).toHaveClass('mx-auto', 'max-w-[calc(960px+2rem)]')
  })

  it('uses the side menu when topNavMaxItems is 0', () => {
    renderShell('/', { sections: few, topNavMaxItems: 0 })
    expect(screen.getByRole('button', { name: 'Collapse the menu' })).toBeInTheDocument()
  })

  it('opens the search from the header, with the pages in it', () => {
    renderShell('/', { sections: few })

    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByRole('option', { name: 'Tasks' })).toBeInTheDocument()
  })
})

describe('AppShell with many pages', () => {
  it('lists the pages in the side menu by section and marks the current one', () => {
    renderShell('/workspace/permissions')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('button', { expanded: true }).map((b) => b.textContent)).toEqual(expect.arrayContaining(['Work', 'Reports', 'Orders', 'Workspace']))
    expect(within(nav).getByRole('link', { name: 'Permissions' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Page content')).toBeInTheDocument()
  })

  it('folds a section and remembers it', () => {
    renderShell('/workspace/permissions')
    const heading = screen.getByRole('button', { name: 'Reports' })

    fireEvent.click(heading)

    expect(heading).toHaveAttribute('aria-expanded', 'false')
    expect(JSON.parse(localStorage.getItem('drawingbook.shell.folded')!)).toEqual(['Reports'])
  })

  it('keeps its state under the storage key it is given', () => {
    renderShell('/', { storageKey: 'acme.menu' })
    fireEvent.click(screen.getByRole('button', { name: 'Collapse the menu' }))
    expect(localStorage.getItem('acme.menu.collapsed')).toBe('true')
  })

  it('opens the folded section of the current page', () => {
    localStorage.setItem('drawingbook.shell.folded', JSON.stringify(['Workspace', 'Reports']))
    renderShell('/workspace/permissions')

    expect(screen.getByRole('button', { name: 'Workspace' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Reports' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens the group of the current page and lets the person close it', () => {
    renderShell('/orders/returns')

    // The section heading and the group are both called Orders
    const [, group] = screen.getAllByRole('button', { name: 'Orders' })
    expect(group).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Returns' })).toHaveAttribute('aria-current', 'page')
    const team = screen.getByRole('button', { name: 'Team' })
    expect(team).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(team)
    expect(team).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(group!)
    expect(group).toHaveAttribute('aria-expanded', 'false')
  })

  it('narrows the side menu to icons and remembers it', () => {
    renderShell()

    fireEvent.click(screen.getByRole('button', { name: 'Collapse the menu' }))

    expect(localStorage.getItem('drawingbook.shell.collapsed')).toBe('true')
    expect(screen.queryByRole('button', { name: 'Reports' })).not.toBeInTheDocument()
    // The links keep their names for screen readers, with the badge
    expect(screen.getByRole('link', { name: 'Permissions' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tasks, 3 due today' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Expand the menu' }))
    expect(localStorage.getItem('drawingbook.shell.collapsed')).toBe('false')
  })

  it('starts narrow when the person left it so', () => {
    localStorage.setItem('drawingbook.shell.collapsed', 'true')
    renderShell()
    expect(screen.getByRole('button', { name: 'Expand the menu' })).toBeInTheDocument()
  })

  it('folds the side menu with Ctrl+B, but not while typing', () => {
    renderShell()

    fireEvent.keyDown(document.body, { key: 'b', ctrlKey: true })
    expect(screen.getByRole('button', { name: 'Expand the menu' })).toBeInTheDocument()

    const field = document.createElement('input')
    document.body.append(field)
    fireEvent.keyDown(field, { key: 'b', ctrlKey: true })
    expect(screen.getByRole('button', { name: 'Expand the menu' })).toBeInTheDocument()
    field.remove()
  })

  it('opens the shortcuts list with Shift+K and ?, listing the menu keys', async () => {
    renderShell()
    fireEvent.keyDown(document.body, { key: 'K', shiftKey: true })
    const dialog = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })
    expect(within(dialog).getByText('Fold the menu')).toBeInTheDocument()
    expect(within(dialog).getByText('Search and jump to a page')).toBeInTheDocument()
    fireEvent.keyDown(document.body, { key: 'K', shiftKey: true })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument())

    fireEvent.keyDown(document.body, { key: '?', shiftKey: true })
    expect(await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument()
  })

  it('goes to a page with G and a letter, and ignores letters without G', () => {
    const { navigate } = renderShell('/', { goTo: { t: { label: 'Tasks', to: '/tasks' }, r: { label: 'Reports', to: '/reports' } } })

    fireEvent.keyDown(document.body, { key: 't' })
    expect(navigate).not.toHaveBeenCalled()
    fireEvent.keyDown(document.body, { key: 'g' })
    fireEvent.keyDown(document.body, { key: 'r' })
    expect(navigate).toHaveBeenCalledWith('/reports')
  })

  it('lists more command groups in the palette', () => {
    const onSelect = vi.fn()
    renderShell('/', { commands: [{ heading: 'Actions', items: [{ id: 'new', label: 'New invoice', onSelect }] }] })

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    fireEvent.click(screen.getByRole('option', { name: 'New invoice' }))

    expect(onSelect).toHaveBeenCalledOnce()
  })

  it('matches the keywords of a page in the palette', () => {
    const sections: NavSection[] = [{ heading: 'Work', items: [{ to: '/tasks', label: 'Tasks', icon: ListChecks, keywords: 'assignments due' }] }]
    renderShell('/', { sections, layout: 'side' })

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'assignments' } })

    expect(screen.getByRole('option', { name: 'Tasks' })).toBeInTheDocument()
  })

  it('draws the controls of actions in the header bar', () => {
    renderShell('/', { layout: 'header-side', actions: <button type="button">Theme</button> })

    expect(within(screen.getAllByRole('banner')[0] as HTMLElement).getByRole('button', { name: 'Theme' })).toBeInTheDocument()
  })

  it('lists a page of a group without an icon', () => {
    const sections: NavSection[] = [{ heading: 'Orders', items: [{ to: '/orders', label: 'Orders', icon: ShoppingCart, children: [{ to: '/orders', label: 'All orders', end: true }] }] }]
    renderShell('/orders', { sections, layout: 'side' })

    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'All orders' })).toHaveAttribute('aria-current', 'page')
  })

  it('opens the menu drawer on a phone, showing the brand in the bar', () => {
    renderShell()
    const open = screen.getByRole('button', { name: 'Open menu' })
    expect(open.parentElement).toHaveTextContent('Acme')

    fireEvent.click(open)

    expect(open).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('AppShell layouts', () => {
  it('puts every page in a full-width header bar with header-full, whatever their number', () => {
    renderShell('/orders/returns', { layout: 'header-full' })

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: /Returns/ })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: /Permissions/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Collapse the menu' })).not.toBeInTheDocument()
  })

  it('uses the side menu with side, even with a few pages', () => {
    renderShell('/', { sections: few, layout: 'side' })
    expect(screen.getByRole('button', { name: 'Collapse the menu' })).toBeInTheDocument()
  })

  it('docks the side menu with side-docked, with the brand, search and account in it', () => {
    renderShell('/', { layout: 'side-docked' })

    const menu = screen.getByRole('navigation', { name: 'Main' }).closest('aside')!
    expect(within(menu).getByRole('link', { name: 'Acme home' })).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: 'Search' })).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: /Ada Lovelace/ })).toBeInTheDocument()
  })

  it('puts the brand, search and account in the header and the pages in a side menu under it with header-side', () => {
    renderShell('/workspace/permissions', { layout: 'header-side' })

    const header = screen.getByRole('banner')
    const menu = screen.getByRole('navigation', { name: 'Main' }).closest('aside')!
    expect(within(header).getByRole('link', { name: 'Acme home' })).toBeInTheDocument()
    expect(within(header).getByRole('button', { name: 'Account: Ada Lovelace' })).toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: 'Acme home' })).not.toBeInTheDocument()
    expect(within(menu).queryByRole('button', { name: /Ada Lovelace/ })).not.toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Permissions' })).toHaveAttribute('aria-current', 'page')

    fireEvent.click(within(header).getByRole('button', { name: 'Search' }))
    expect(screen.getByRole('option', { name: 'Tasks' })).toBeInTheDocument()
  })

  it('folds the side menu under the header from its foot, and with Ctrl+B', () => {
    renderShell('/', { layout: 'header-side' })

    fireEvent.click(screen.getByRole('button', { name: 'Collapse the menu' }))
    expect(screen.getByRole('button', { name: 'Expand the menu' })).toBeInTheDocument()
    fireEvent.keyDown(document.body, { key: 'b', ctrlKey: true })
    expect(screen.getByRole('button', { name: 'Collapse the menu' })).toBeInTheDocument()
  })

  it('opens the side menu as a drawer from the header button with header-side', () => {
    renderShell('/', { layout: 'header-side' })

    const open = screen.getByRole('button', { name: 'Open menu' })
    fireEvent.click(open)
    expect(open).toHaveAttribute('aria-expanded', 'true')
  })

  it('puts a search field in the header and the pages on a row under it with header-search', () => {
    renderShell('/tasks', { layout: 'header-search' })

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('button', { name: 'Search' })).toHaveTextContent('Search or jump to…')
    expect(within(header).getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Tasks/ })).toHaveAttribute('aria-current', 'page')
  })

  it('lists the menu key only when there is a side menu', async () => {
    renderShell('/', { layout: 'header-full' })
    fireEvent.keyDown(document.body, { key: 'K', shiftKey: true })
    const dialog = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })
    expect(within(dialog).queryByText('Fold the menu')).not.toBeInTheDocument()
  })

  it('shows the page without a menu or bar in the frameless layout, with the pages still in search', () => {
    renderShell('/tasks', { layout: 'frameless', actions: <button type="button">Help</button> })

    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Acme home' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ada Lovelace/ })).toBeInTheDocument()
    expect(screen.getByText('Page content')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByRole('option', { name: 'Tasks' })).toBeInTheDocument()
  })
})

describe('AppShell background', () => {
  const pageBackground = () => document.documentElement.dataset.background

  it('leaves the default glow without an attribute', () => {
    renderShell('/')
    expect(pageBackground()).toBeUndefined()
  })

  it('sets the chosen background on the page and removes it when the shell goes', () => {
    const { unmount } = renderShell('/', { background: 'dots' })
    expect(pageBackground()).toBe('dots')

    unmount()
    expect(pageBackground()).toBeUndefined()
  })

  it('sets a custom background as properties on the page and removes them when the shell goes', () => {
    const root = document.documentElement
    const { unmount } = renderShell('/', { background: { image: 'url(/bg.jpg)', darkImage: 'url(/bg-dark.jpg)', position: 'top' } })
    expect(pageBackground()).toBe('custom')
    expect(root.style.getPropertyValue('--shell-bg-image')).toBe('url(/bg.jpg)')
    expect(root.style.getPropertyValue('--shell-bg-image-dark')).toBe('url(/bg-dark.jpg)')
    expect(root.style.getPropertyValue('--shell-bg-position')).toBe('top')
    expect(root.style.getPropertyValue('--shell-bg-size')).toBe('')

    unmount()
    expect(pageBackground()).toBeUndefined()
    expect(root.style.getPropertyValue('--shell-bg-image')).toBe('')
  })
})
