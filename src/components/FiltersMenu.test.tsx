import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FiltersMenu, { FilterChips, countFilters, type FilterField } from './FiltersMenu'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 18, 10))
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
})

/** One field of each kind, all off unless values are given; the callbacks are spies. */
function fields(values: { dept?: string; status?: string; teams?: string[]; day?: string; amount?: boolean; statusHidden?: boolean } = {}) {
  const spies = { dept: vi.fn(), status: vi.fn(), teams: vi.fn(), day: vi.fn(), amount: vi.fn() }
  const list: FilterField[] = [
    {
      kind: 'select',
      key: 'dept',
      label: 'Department',
      value: values.dept ?? '',
      onChange: spies.dept,
      any: 'All departments',
      options: [
        { value: '1', label: 'Engineering' },
        { value: '2', label: 'Design' },
      ],
    },
    {
      kind: 'pills',
      key: 'status',
      label: 'Status',
      value: values.status ?? 'all',
      initial: 'all',
      hidden: values.statusHidden,
      onChange: spies.status,
      options: [
        { key: 'all', label: 'All' },
        { key: 'late', label: 'Late' },
      ],
    },
    {
      kind: 'multi',
      key: 'teams',
      label: 'Teams',
      value: values.teams ?? [],
      onChange: spies.teams,
      any: 'All teams',
      options: [
        { value: 'a', label: 'Alpha' },
        { value: 'b', label: 'Beta' },
        { value: 'c', label: 'Gamma' },
      ],
    },
    { kind: 'date', key: 'day', label: 'Day', value: values.day ?? '', onChange: spies.day },
    { kind: 'custom', key: 'amount', label: 'Amount', on: !!values.amount, chip: 'Over $1,000', clear: spies.amount, render: () => <p>Amount controls</p> },
  ]
  return { list, spies }
}

describe('countFilters', () => {
  it('counts the fields that are on, not the hidden ones', () => {
    expect(countFilters(fields().list)).toBe(0)
    expect(countFilters(fields({ dept: '1', status: 'late', teams: ['a'], day: '2026-11-18', amount: true }).list)).toBe(5)
    expect(countFilters(fields({ status: 'late', statusHidden: true }).list)).toBe(0)
  })
})

describe('FilterChips', () => {
  it('draws nothing while no filter is on', () => {
    const { container } = render(<FilterChips fields={fields().list} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('says what each filter that is on keeps', () => {
    render(<FilterChips fields={fields({ dept: '2', status: 'late', teams: ['a', 'b', 'c'], day: '2026-11-18', amount: true }).list} />)

    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Department: Design',
      'Status: Late',
      'Teams: Alpha +2',
      'Day: Wed 18 Nov',
      'Amount: Over $1,000',
      'Clear all',
    ])
  })

  it('names two choices of a multiple choice in full', () => {
    render(<FilterChips fields={fields({ teams: ['a', 'c'] }).list} />)
    expect(screen.getByRole('listitem')).toHaveTextContent('Teams: Alpha, Gamma')
  })

  it('turns a filter off from its chip', async () => {
    const { list, spies } = fields({ dept: '2', teams: ['a'], status: 'late', amount: true })
    render(<FilterChips fields={list} />)

    fireEvent.click(screen.getByRole('button', { name: 'Remove Department: Design' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Teams: Alpha' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Status: Late' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Amount: Over $1,000' }))

    await waitFor(() => expect(spies.amount).toHaveBeenCalled())
    expect(spies.dept).toHaveBeenCalledWith('')
    expect(spies.teams).toHaveBeenCalledWith([])
    expect(spies.status).toHaveBeenCalledWith('all')
  })

  it('clears every filter, or does what the page says', () => {
    const { list, spies } = fields({ dept: '2', day: '2026-11-18' })
    const { rerender } = render(<FilterChips fields={list} />)

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(spies.dept).toHaveBeenCalledWith('')
    expect(spies.day).toHaveBeenCalledWith('')

    const onClear = vi.fn()
    rerender(<FilterChips fields={list} onClear={onClear} />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('leaves out a hidden filter', () => {
    const { container } = render(<FilterChips fields={fields({ status: 'late', statusHidden: true }).list} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('FiltersMenu', () => {
  const openPanel = () => {
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    return screen.getByRole('dialog', { name: 'Filters' })
  }

  it('counts the filters that are on on its button', () => {
    render(<FiltersMenu fields={fields({ dept: '1', teams: ['a', 'b'] }).list} />)
    expect(screen.getByRole('button', { name: /Filters/ })).toHaveTextContent('Filters2')
  })

  it('shows a control for each field and the summary', () => {
    render(<FiltersMenu fields={fields().list} summary="Showing 9 of 9 people" />)

    const panel = openPanel()

    expect(within(panel).getByRole('button', { name: 'Department' })).toHaveTextContent('All departments')
    expect(within(panel).getByRole('group', { name: 'Status' })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'All teams' })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Any day' })).toBeInTheDocument()
    expect(within(panel).getByText('Amount controls')).toBeInTheDocument()
    expect(within(panel).getByText('Showing 9 of 9 people')).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Clear all' })).toBeDisabled()
  })

  it('leaves out a hidden field', () => {
    render(<FiltersMenu fields={fields({ statusHidden: true }).list} />)
    expect(within(openPanel()).queryByRole('group', { name: 'Status' })).not.toBeInTheDocument()
  })

  it('reports a choice in a list and in the pills', () => {
    const { list, spies } = fields()
    render(<FiltersMenu fields={list} />)
    const panel = openPanel()

    fireEvent.click(within(panel).getByRole('button', { name: 'Department' }))
    fireEvent.click(screen.getByRole('option', { name: 'Design' }))
    fireEvent.click(within(panel).getByRole('button', { name: 'Late' }))

    expect(spies.dept).toHaveBeenCalledWith('2')
    expect(spies.status).toHaveBeenCalledWith('late')
  })

  it('lists the values of a list under their headings', () => {
    const grouped: FilterField = {
      kind: 'select',
      key: 'team',
      label: 'Team',
      value: '',
      onChange: () => {},
      any: 'All teams',
      options: [
        { value: '1', label: 'Design', group: 'Website' },
        { value: '2', label: 'Support' },
      ],
    }
    render(<FiltersMenu fields={[grouped]} />)

    fireEvent.click(within(openPanel()).getByRole('button', { name: 'Team' }))

    const listbox = screen.getByRole('listbox', { name: 'Team' })
    expect(within(listbox).getByText('Website')).toBeInTheDocument()
    expect(within(listbox).getByText('Other')).toBeInTheDocument()
  })

  it('clears the filters that are on', () => {
    const { list, spies } = fields({ dept: '1', status: 'late' })
    render(<FiltersMenu fields={list} />)

    fireEvent.click(within(openPanel()).getByRole('button', { name: 'Clear all' }))

    expect(spies.dept).toHaveBeenCalledWith('')
    expect(spies.status).toHaveBeenCalledWith('all')
    expect(spies.teams).not.toHaveBeenCalled()
    expect(spies.amount).not.toHaveBeenCalled()
  })

  it('clears as the page says', () => {
    const onClear = vi.fn()
    render(<FiltersMenu fields={fields({ dept: '1' }).list} onClear={onClear} />)

    fireEvent.click(within(openPanel()).getByRole('button', { name: 'Clear all' }))

    expect(onClear).toHaveBeenCalledOnce()
  })

  it('closes with Done and gives the focus back to the button', async () => {
    render(<FiltersMenu fields={fields().list} />)
    const panel = openPanel()

    fireEvent.click(within(panel).getByRole('button', { name: 'Done' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Filters/ })).toHaveFocus()
  })

  it('moves the focus into the panel and keeps Tab inside it', () => {
    render(<FiltersMenu fields={fields().list} />)
    const panel = openPanel()
    const controls = within(panel).getAllByRole('button').filter((b) => !(b as HTMLButtonElement).disabled)

    expect(controls[0]).toHaveFocus()
    fireEvent.keyDown(controls[0]!, { key: 'Tab', shiftKey: true })
    expect(within(panel).getByRole('button', { name: 'Done' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(controls[0]).toHaveFocus()
  })

  it('can be opened by the page', () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(<FiltersMenu fields={fields().list} open={false} onOpenChange={onOpenChange} />)

    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(<FiltersMenu fields={fields().list} open onOpenChange={onOpenChange} />)
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
  })

  it('clears the filters with Escape when nothing else is open', () => {
    const onClear = vi.fn()
    render(<FiltersMenu fields={fields({ dept: '1' }).list} onClear={onClear} />)

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onClear).toHaveBeenCalledOnce()
  })

  it('leaves the filters alone on Escape while the panel is open, a field is typed in, or none is on', () => {
    const onClear = vi.fn()
    const { rerender } = render(
      <>
        <input aria-label="Search" />
        <FiltersMenu fields={fields({ dept: '1' }).list} onClear={onClear} />
      </>,
    )

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'Escape' })
    openPanel()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    rerender(<FiltersMenu fields={fields().list} onClear={onClear} />)
    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onClear).not.toHaveBeenCalled()
  })
})
