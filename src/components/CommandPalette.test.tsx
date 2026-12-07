import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { CalendarDays, LayoutDashboard } from 'lucide-react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import CommandPalette, { type CommandGroup } from './CommandPalette'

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

const archive = vi.fn()

const groups: CommandGroup[] = [
  {
    heading: 'Pages',
    items: [
      { id: '/', label: 'Overview', icon: LayoutDashboard, to: '/' },
      { id: '/calendar', label: 'Calendar', icon: CalendarDays, to: '/calendar' },
    ],
  },
  { heading: 'Actions', items: [{ id: 'archive', label: 'Archive the month', onSelect: archive }] },
  { heading: 'People', searchOnly: true, items: [{ id: 'p1', label: 'Grace Hopper', keywords: 'grace@example.com', hint: 'Open profile', to: '/people/1' }] },
]

function Harness({ startOpen = false }: { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <>
      <button type="button">Outside</button>
      <CommandPalette open={open} onOpenChange={setOpen} groups={groups} label="Search Acme" placeholder="Search pages and people…" />
    </>
  )
}

const dialog = () => screen.queryByRole('dialog') ?? screen.queryByLabelText('Search Acme')

describe('CommandPalette', () => {
  it('opens and closes with Ctrl+K', async () => {
    renderWithProviders(<Harness />)
    expect(dialog()).toBeNull()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByPlaceholderText('Search pages and people…')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    await waitFor(() => expect(screen.queryByPlaceholderText('Search pages and people…')).not.toBeInTheDocument())
  })

  it('lists the groups, and a search-only group once something is typed', () => {
    renderWithProviders(<Harness startOpen />)

    expect(screen.getByRole('option', { name: 'Overview' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Archive the month' })).toBeInTheDocument()
    expect(screen.queryByText('Grace Hopper')).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'grace@' } })

    const person = screen.getByRole('option', { name: /Grace Hopper/ })
    expect(within(person).getByText('Open profile')).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Overview' })).not.toBeInTheDocument()
  })

  it('says when nothing matches', () => {
    renderWithProviders(<Harness startOpen />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'zzzz' } })
    expect(screen.getByText('No results')).toBeInTheDocument()
  })

  it('opens an address through the router and closes', async () => {
    const { navigate } = renderWithProviders(<Harness startOpen />)

    await act(async () => fireEvent.click(screen.getByRole('option', { name: 'Calendar' })))

    expect(navigate).toHaveBeenCalledWith('/calendar')
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())
  })

  it('runs an action', async () => {
    const { navigate } = renderWithProviders(<Harness startOpen />)

    await act(async () => fireEvent.click(screen.getByRole('option', { name: 'Archive the month' })))

    expect(archive).toHaveBeenCalledOnce()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('closes on Escape', async () => {
    renderWithProviders(<Harness startOpen />)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())
  })

  it('closes on a click outside, not on a click inside', async () => {
    renderWithProviders(<Harness startOpen />)
    const input = screen.getByRole('combobox')

    fireEvent.mouseDown(input)
    expect(screen.getByRole('combobox')).toBeInTheDocument()

    fireEvent.mouseDown(input.closest('.overlay-in')!)
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())
  })
})
