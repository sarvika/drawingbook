import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppliedFilters, FilterSummary, FiltersButton, PillRow } from './Filters'

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

describe('FiltersButton', () => {
  it('says whether the panel is open and counts the filters that are on', () => {
    const onClick = vi.fn()
    const { rerender } = render(<FiltersButton open={false} count={0} onClick={onClick} />)
    const button = screen.getByRole('button', { name: 'Filters' })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()

    rerender(<FiltersButton open count={3} onClick={onClick} />)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveTextContent('Filters3')
  })
})

describe('PillRow', () => {
  const options = [
    { key: 'all', label: 'All', n: 12 },
    { key: 'late', label: 'Late', n: 3 },
    { key: 'done', label: 'Done' },
  ] as const

  it('marks the chosen pill and shows the counts', () => {
    render(<PillRow label="Status" value="late" options={options} onChange={() => {}} />)

    const group = screen.getByRole('group', { name: 'Status' })
    expect(within(group).getByText('Status')).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Late3' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(group).getByRole('button', { name: 'All12' })).toHaveAttribute('aria-pressed', 'false')
    expect(within(group).getByRole('button', { name: 'Done' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('reports the pill that is pressed', () => {
    const onChange = vi.fn()
    render(<PillRow label="Status" value="all" options={options} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(onChange).toHaveBeenCalledWith('done')
  })

  it('moves the focus between the pills with Left, Right, Home and End', () => {
    render(<PillRow label="Status" value="all" options={options} onChange={() => {}} />)
    const all = screen.getByRole('button', { name: 'All12' })
    all.focus()

    fireEvent.keyDown(all, { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: 'Late3' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    expect(all).toHaveFocus()
    fireEvent.keyDown(all, { key: 'ArrowLeft', altKey: true })
    expect(all).toHaveFocus()
  })

  it('names the row for screen readers only when bare', () => {
    render(<PillRow label="Status" value="all" options={options} onChange={() => {}} bare />)

    expect(screen.getByRole('group', { name: 'Status' })).toBeInTheDocument()
    expect(screen.queryByText('Status')).not.toBeInTheDocument()
  })
})

describe('AppliedFilters', () => {
  const items = [
    { key: 'team', text: 'Team: Platform' },
    { key: 'status', text: 'Status: Late' },
  ]

  it('lists the filters that are on and removes one', async () => {
    const onRemove = vi.fn()
    render(<AppliedFilters items={items} onRemove={onRemove} onClear={() => {}} />)

    const list = screen.getByRole('list', { name: 'Filters that are on' })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Team: Platform', 'Status: Late', 'Clear all'])

    fireEvent.click(screen.getByRole('button', { name: 'Remove Status: Late' }))

    // The chip shrinks away first
    expect(onRemove).not.toHaveBeenCalled()
    await waitFor(() => expect(onRemove).toHaveBeenCalledWith('status'))
  })

  it('clears every filter at once', () => {
    const onClear = vi.fn()
    render(<AppliedFilters items={items} onRemove={() => {}} onClear={onClear} />)

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))

    expect(onClear).toHaveBeenCalledOnce()
  })

  it('has no Clear all for a single filter', () => {
    render(<AppliedFilters items={[items[0]!]} onRemove={() => {}} onClear={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument()
  })
})

describe('FilterSummary', () => {
  it('counts items when no noun is given', () => {
    render(<FilterSummary shown={2} total={5} canClear={false} onClear={() => {}} />)

    expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 2 of 5 items')
  })

  it('says how many people match and clears', () => {
    const onClear = vi.fn()
    render(<FilterSummary shown={4} total={9} noun="people" canClear onClear={onClear} />)

    expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 4 of 9 people')
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('cannot clear while no filter is on', () => {
    render(<FilterSummary shown={9} total={9} canClear={false} onClear={() => {}} />)
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeDisabled()
  })
})
