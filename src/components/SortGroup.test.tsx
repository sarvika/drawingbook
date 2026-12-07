import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Calendar, Folder, User } from 'lucide-react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FiltersMenu from './FiltersMenu'
import SortGroup from './SortGroup'
import { renderWithProviders } from '../test/render'
import { GlobalKeys } from '../test/GlobalKeys'

const sorts = [
  { key: 'name', label: 'Name', order: ['A to Z', 'Z to A'] },
  { key: 'amount', label: 'Amount', order: ['Most first', 'Fewest first'] },
] as const

const groups = [
  { key: 'none', label: 'None', icon: Folder },
  { key: 'person', label: 'Person', icon: User },
  { key: 'day', label: 'Day', icon: Calendar },
] as const

type Props = Partial<Parameters<typeof SortGroup<'name' | 'amount', 'none' | 'person' | 'day'>>[0]>

function renderSortGroup(props: Props = {}) {
  const handlers = { onSort: vi.fn(), onGroup: vi.fn(), onReset: vi.fn() }
  render(<SortGroup sorts={sorts} sort="name" reverse={false} groups={groups} group="none" isDefault {...handlers} {...props} />)
  return handlers
}

const openPanel = () => fireEvent.click(screen.getByRole('button', { name: /Sort & group/ }))

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

describe('SortGroup', () => {
  it('opens and closes its panel from the button', async () => {
    renderSortGroup()
    const button = screen.getByRole('button', { name: /Sort & group/ })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    openPanel()
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('dialog', { name: 'Sort and group' })).toBeInTheDocument()

    fireEvent.click(button)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('marks a view that is not the default one', () => {
    renderSortGroup({ isDefault: false })

    expect(screen.getByRole('button', { name: /Sort & group/ })).toHaveTextContent('Changed from the default')
  })

  it('shows no mark and turns Reset off for the default view', () => {
    renderSortGroup()
    expect(screen.getByRole('button', { name: /Sort & group/ })).not.toHaveTextContent('Changed from the default')

    openPanel()
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
  })

  it('sorts by another key in its first order', () => {
    const { onSort } = renderSortGroup({ reverse: true })
    openPanel()

    expect(screen.getByRole('button', { name: 'Name' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Amount' }))

    expect(onSort).toHaveBeenCalledWith('amount', false)
  })

  it('names the order in words and reverses it', () => {
    const { onSort } = renderSortGroup({ sort: 'amount' })
    openPanel()

    expect(screen.getByRole('button', { name: 'Most first' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Most first', { selector: 'p' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fewest first' }))

    expect(onSort).toHaveBeenCalledWith('amount', true)
  })

  it('groups the list', () => {
    const { onGroup } = renderSortGroup()
    openPanel()

    expect(screen.getByRole('button', { name: 'None' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Day' }))

    expect(onGroup).toHaveBeenCalledWith('day')
  })

  it('leaves out grouping when the list has none', () => {
    renderSortGroup({ groups: undefined, group: undefined, onGroup: undefined })
    openPanel()

    expect(screen.queryByText('Group by')).not.toBeInTheDocument()
  })

  it('folds and unfolds every section while grouped', () => {
    const sections = { fold: vi.fn(), unfold: vi.fn() }
    renderSortGroup({ group: 'person', sections })
    openPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Fold all' }))
    fireEvent.click(screen.getByRole('button', { name: 'Unfold all' }))

    expect(sections.fold).toHaveBeenCalledOnce()
    expect(sections.unfold).toHaveBeenCalledOnce()
  })

  it('names the buttons for one level when the sections nest', () => {
    const sections = { fold: vi.fn(), unfold: vi.fn(), nested: true }
    renderSortGroup({ group: 'person', sections })
    openPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Fold a level' }))
    fireEvent.click(screen.getByRole('button', { name: 'Unfold a level' }))

    expect(sections.fold).toHaveBeenCalledOnce()
    expect(sections.unfold).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Fold all' })).not.toBeInTheDocument()
  })

  it('unfolds with Shift+Down and folds with Shift+Up while grouped', () => {
    const sections = { fold: vi.fn(), unfold: vi.fn() }
    const props = { sorts, sort: 'name' as const, reverse: false, groups, onSort: vi.fn(), onGroup: vi.fn(), onReset: vi.fn(), isDefault: true }
    const { unmount } = renderWithProviders(<><GlobalKeys /><SortGroup {...props} group="person" sections={sections} /></>)

    fireEvent.keyDown(document.body, { key: 'ArrowDown', shiftKey: true })
    fireEvent.keyDown(document.body, { key: 'ArrowUp', shiftKey: true })
    expect(sections.unfold).toHaveBeenCalledOnce()
    expect(sections.fold).toHaveBeenCalledOnce()
    unmount()

    // Not grouped: no sections to fold
    renderWithProviders(<><GlobalKeys /><SortGroup {...props} group="none" sections={null} /></>)
    fireEvent.keyDown(document.body, { key: 'ArrowUp', shiftKey: true })
    expect(sections.fold).toHaveBeenCalledOnce()
  })

  it('resets a changed view', () => {
    const { onReset } = renderSortGroup({ isDefault: false })
    openPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))

    expect(onReset).toHaveBeenCalledOnce()
  })

  it('can be used from the keyboard alone', () => {
    const { onSort, onGroup } = renderSortGroup()
    openPanel()

    expect(screen.getByRole('button', { name: 'A to Z' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: 'Z to A' })).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Name' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    fireEvent.click(document.activeElement!)
    expect(onSort).toHaveBeenCalledWith('amount', false)

    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'None' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    fireEvent.click(document.activeElement!)
    expect(onGroup).toHaveBeenCalledWith('day')
  })

  it('moves down the panel with the arrow keys', () => {
    renderSortGroup({ group: 'person' })
    openPanel()

    expect(screen.getByRole('button', { name: 'A to Z' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: 'Name' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: 'Person' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(screen.getByRole('button', { name: 'Name' })).toHaveFocus()
  })

  it('sets the grouping back to the default with Escape', () => {
    const { onGroup } = renderSortGroup({ group: 'day', defaultGroup: 'none' })

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onGroup).toHaveBeenCalledWith('none')
  })

  it('leaves the grouping alone on Escape while the panel is open, a field is typed in, or it is the default', () => {
    const handlers = { onSort: vi.fn(), onGroup: vi.fn(), onReset: vi.fn() }
    const { rerender } = render(
      <>
        <input aria-label="Search" />
        <SortGroup sorts={sorts} sort="name" reverse={false} groups={groups} group="day" defaultGroup="none" isDefault={false} {...handlers} />
      </>,
    )

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'Escape' })
    openPanel()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    rerender(<SortGroup sorts={sorts} sort="name" reverse={false} groups={groups} group="none" defaultGroup="none" isDefault {...handlers} />)
    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(handlers.onGroup).not.toHaveBeenCalled()
  })

  it('clears the filters and the grouping with one Escape', () => {
    const onClear = vi.fn()
    const handlers = { onSort: vi.fn(), onGroup: vi.fn(), onReset: vi.fn() }
    const state = { kind: 'pills', key: 'state', label: 'State', value: 'open', initial: 'all', onChange: () => {}, options: [{ key: 'all', label: 'All' }, { key: 'open', label: 'Open' }] } as const
    render(
      <>
        <FiltersMenu fields={[state]} onClear={onClear} />
        <SortGroup sorts={sorts} sort="name" reverse={false} groups={groups} group="day" defaultGroup="none" isDefault={false} {...handlers} />
      </>,
    )

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onClear).toHaveBeenCalledOnce()
    expect(handlers.onGroup).toHaveBeenCalledWith('none')
  })

  it('closes on Done and gives the focus back to the button', async () => {
    renderSortGroup()
    openPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))

    const button = screen.getByRole('button', { name: /Sort & group/ })
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
