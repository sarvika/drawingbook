import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { CalendarDays, LayoutDashboard } from 'lucide-react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import CommandPalette, { useCommandSearch, type CommandGroup } from './CommandPalette'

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

function Harness({ startOpen = false, onSearchChange }: { startOpen?: boolean; onSearchChange?: (search: string) => void }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <>
      <button type="button">Outside</button>
      <CommandPalette open={open} onOpenChange={setOpen} groups={groups} label="Search Acme" placeholder="Search pages and people…" onSearchChange={onSearchChange} />
    </>
  )
}

function SearchHarness({ load }: { load: (search: string, signal: AbortSignal) => Promise<readonly CommandGroup[]> }) {
  const search = useCommandSearch(load, { delay: 0 })
  return <CommandPalette open onOpenChange={() => {}} groups={[...groups, ...search.groups]} onSearchChange={search.onSearchChange} loading={search.loading} />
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

  it('reports the typed text, and an empty text when it closes itself', async () => {
    const onSearchChange = vi.fn()
    renderWithProviders(<Harness startOpen onSearchChange={onSearchChange} />)

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'cal' } })
    expect(onSearchChange).toHaveBeenLastCalledWith('cal')

    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    expect(onSearchChange).toHaveBeenLastCalledWith('')
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())
  })

  it('starts empty after closing with Ctrl+K', async () => {
    const onSearchChange = vi.fn()
    renderWithProviders(<Harness startOpen onSearchChange={onSearchChange} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'cal' } })

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(onSearchChange).toHaveBeenLastCalledWith('')
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByRole('combobox')).toHaveValue('')
  })

  it('shows loaded results as given, and Searching while they load', async () => {
    let resolve: (groups: readonly CommandGroup[]) => void = () => {}
    const load = vi.fn((_search: string, _signal: AbortSignal) => new Promise<readonly CommandGroup[]>((r) => (resolve = r)))
    renderWithProviders(<SearchHarness load={load} />)

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'q3' } })
    expect(screen.getByText('Searching…')).toBeInTheDocument()
    expect(screen.queryByText('No results')).not.toBeInTheDocument()
    await waitFor(() => expect(load).toHaveBeenCalledWith('q3', expect.any(AbortSignal)))

    // The label does not contain the typed text; the palette shows it anyway
    await act(async () => resolve([{ heading: 'Orders', items: [{ id: 'o1', label: 'Order 1042', to: '/orders/1042' }] }]))
    expect(screen.getByRole('option', { name: 'Order 1042' })).toBeInTheDocument()
    expect(screen.queryByText('Searching…')).not.toBeInTheDocument()
  })

  it('cancels the load of older text and ignores its answer', async () => {
    const calls: { search: string; signal: AbortSignal; resolve: (g: readonly CommandGroup[]) => void }[] = []
    const load = (search: string, signal: AbortSignal) => new Promise<readonly CommandGroup[]>((resolve) => calls.push({ search, signal, resolve }))
    renderWithProviders(<SearchHarness load={load} />)
    const input = screen.getByRole('combobox')

    fireEvent.change(input, { target: { value: 'a' } })
    await waitFor(() => expect(calls).toHaveLength(1))
    fireEvent.change(input, { target: { value: 'ab' } })
    await waitFor(() => expect(calls).toHaveLength(2))
    expect(calls[0]!.signal.aborted).toBe(true)

    await act(async () => calls[0]!.resolve([{ heading: 'Old', items: [{ id: 'x', label: 'Stale', to: '/x' }] }]))
    expect(screen.queryByText('Stale')).not.toBeInTheDocument()
    expect(screen.getByText('Searching…')).toBeInTheDocument()

    await act(async () => calls[1]!.resolve([{ heading: 'New', items: [{ id: 'y', label: 'Fresh', to: '/y' }] }]))
    expect(screen.getByRole('option', { name: 'Fresh' })).toBeInTheDocument()
  })
})
