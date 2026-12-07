import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Upload, UserRound } from 'lucide-react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import { AccountMenu, Brand, RailTip, SearchButton } from './ShellParts'

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})

describe('Brand', () => {
  it('links home and shows the name and detail', () => {
    renderWithProviders(<Brand name="Acme" detail="Northwind" />)

    const link = screen.getByRole('link', { name: 'Acme home' })
    expect(link).toHaveAttribute('href', '/')
    expect(link).toHaveTextContent('AAcmeNorthwind')
  })

  it('shows the mark alone when told, and a logo of its own', () => {
    renderWithProviders(<Brand name="Acme" text="never" logo={<img alt="" src="/logo.svg" />} />)

    const link = screen.getByRole('link', { name: 'Acme home' })
    expect(link).toHaveTextContent('')
    expect(link.querySelector('img')).toHaveAttribute('src', '/logo.svg')
  })
})

describe('SearchButton', () => {
  it('opens the search and names its shortcut', () => {
    const onClick = vi.fn()
    renderWithProviders(<SearchButton onClick={onClick} layout="full" />)
    const button = screen.getByRole('button', { name: 'Search' })
    expect(button).toHaveAttribute('title', 'Search (Ctrl+K)')
    expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+K')
    expect(button).toHaveTextContent('SearchCtrl+K')

    fireEvent.click(button)

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is the icon alone in the narrow side menu', () => {
    renderWithProviders(<SearchButton onClick={() => {}} layout="icon" />)
    expect(screen.getByRole('button', { name: 'Search' }).textContent).toBe('')
  })
})

describe('RailTip', () => {
  it('names the icon on hover and on focus while enabled', () => {
    renderWithProviders(
      <RailTip label="Reports" hint="G R" enabled>
        <button type="button">icon</button>
      </RailTip>,
    )

    fireEvent.mouseEnter(screen.getByRole('button').parentElement!)
    expect(screen.getByRole('tooltip')).toHaveTextContent('ReportsG R')

    fireEvent.mouseLeave(screen.getByRole('button').parentElement!)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    fireEvent.focus(screen.getByRole('button'))
    expect(screen.getByRole('tooltip')).toHaveTextContent('Reports')
  })

  it('stays hidden while the side menu shows its words', () => {
    renderWithProviders(
      <RailTip label="Reports" enabled={false}>
        <button type="button">icon</button>
      </RailTip>,
    )

    fireEvent.mouseEnter(screen.getByRole('button').parentElement!)

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})

describe('AccountMenu', () => {
  const user = { name: 'Ada Lovelace', email: 'ada@example.com', detail: 'Admin · Engineer' }
  const items = [{ to: '/profile', label: 'Profile', icon: UserRound }, { to: '/imports', label: 'Imports', icon: Upload }]

  const menuElement = () => document.getElementById(screen.getByRole('button', { name: 'Account: Ada Lovelace' }).getAttribute('aria-controls') ?? '')
  const openMenu = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Account: Ada Lovelace' }))
    return menuElement()!
  }

  it('shows who is signed in, the rows, the theme switch and Sign out', () => {
    renderWithProviders(<AccountMenu user={user} items={items} placement="bar" signOut="/logout" />)
    const button = screen.getByRole('button', { name: 'Account: Ada Lovelace' })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    const menu = openMenu()

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(menu).toHaveTextContent('Ada Lovelace')
    expect(menu).toHaveTextContent('ada@example.com')
    expect(menu).toHaveTextContent('Admin · Engineer')
    expect(within(menu).getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile')
    expect(within(menu).getByRole('link', { name: 'Imports' })).toHaveAttribute('href', '/imports')
    expect(within(menu).getByRole('link', { name: 'Sign out' })).toHaveAttribute('href', '/logout')
    expect(within(menu).getByRole('switch', { name: 'Appearance: dark mode' })).toBeInTheDocument()
  })

  it('runs an action row and a sign-out action, and leaves Sign out out without one', async () => {
    const onSelect = vi.fn()
    const signOut = vi.fn()
    const { unmount } = renderWithProviders(<AccountMenu user={user} items={[{ label: 'Switch team', onSelect }]} placement="bar" signOut={signOut} />)

    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Switch team' }))
    expect(onSelect).toHaveBeenCalledOnce()
    await waitFor(() => expect(menuElement()).toBeNull())
    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalledOnce()
    unmount()

    renderWithProviders(<AccountMenu user={user} placement="bar" />)
    expect(within(openMenu()).queryByText('Sign out')).not.toBeInTheDocument()
  })

  it('shows the name and detail in the wide side menu', () => {
    renderWithProviders(<AccountMenu user={user} placement="sidebar" />)
    expect(screen.getByRole('button', { name: 'Account: Ada Lovelace' })).toHaveTextContent('Ada LovelaceAdmin · Engineer')
  })

  it('names the person on hover in the narrow side menu', () => {
    renderWithProviders(<AccountMenu user={user} placement="sidebar" narrow />)
    expect(screen.getByRole('button', { name: 'Account: Ada Lovelace' })).toHaveAttribute('title', 'Ada Lovelace')
  })

  it('closes on Escape and gives the focus back', async () => {
    renderWithProviders(<AccountMenu user={user} placement="bar" />)
    openMenu()

    fireEvent.keyDown(document, { key: 'Escape' })

    await waitFor(() => expect(menuElement()).toBeNull())
    expect(screen.getByRole('button', { name: 'Account: Ada Lovelace' })).toHaveFocus()
  })

  it('closes on a click outside, not inside', async () => {
    renderWithProviders(<AccountMenu user={user} placement="bar" />)
    const menu = openMenu()

    fireEvent.mouseDown(menu)
    expect(menuElement()).not.toBeNull()

    fireEvent.mouseDown(document.body)
    await waitFor(() => expect(menuElement()).toBeNull())
  })

  it('draws the menu on the page body, so a container that hides its overflow cannot clip it', () => {
    renderWithProviders(<div style={{ overflow: 'hidden' }}><AccountMenu user={user} placement="sidebar" /></div>)
    const menu = openMenu()

    expect(menu.parentElement).toBe(document.body)
  })

  it('moves Tab from the button into the menu, and closes it past the last row', async () => {
    renderWithProviders(<AccountMenu user={user} items={items} placement="bar" signOut="/logout" />)
    const button = screen.getByRole('button', { name: 'Account: Ada Lovelace' })
    const menu = openMenu()

    fireEvent.keyDown(button, { key: 'Tab' })
    const profile = within(menu).getByRole('link', { name: 'Profile' })
    expect(profile).toHaveFocus()

    fireEvent.keyDown(profile, { key: 'Tab', shiftKey: true })
    expect(button).toHaveFocus()

    const signOut = within(menu).getByRole('link', { name: 'Sign out' })
    signOut.focus()
    fireEvent.keyDown(signOut, { key: 'Tab' })
    expect(button).toHaveFocus()
    await waitFor(() => expect(menuElement()).toBeNull())
  })

  it('closes when a page is opened from it', async () => {
    const { navigate } = renderWithProviders(<AccountMenu user={user} items={items} placement="bar" />)
    const menu = openMenu()

    fireEvent.click(within(menu).getByRole('link', { name: 'Profile' }))

    expect(navigate).toHaveBeenCalledWith('/profile')
    await waitFor(() => expect(menuElement()).toBeNull())
  })
})
