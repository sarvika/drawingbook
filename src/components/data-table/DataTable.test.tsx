import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DataTable, { type DataColumn, type DataTableProps } from './DataTable'

interface Person {
  id: number
  name: string
  code: string
  score: number | null
  rate: number
}

const PEOPLE: Person[] = [
  { id: 1, name: 'Grace Hopper', code: 'E002', score: 40, rate: 50 },
  { id: 2, name: 'Ada Lovelace', code: 'E001', score: 12.5, rate: 70 },
  { id: 3, name: 'Alan Turing', code: 'E003', score: null, rate: 60 },
]

const COLUMNS: DataColumn<Person>[] = [
  { key: 'name', header: 'Name', sortValue: (p) => p.name, searchText: (p) => p.name, cell: (p) => p.name, total: (rows) => `${rows.length} people` },
  { key: 'code', header: 'Code', searchText: (p) => p.code, cell: (p) => p.code },
  {
    key: 'score',
    header: 'Score',
    align: 'right',
    sortValue: (p) => p.score,
    cell: (p) => p.score ?? '-',
    total: (rows) => `${rows.reduce((n, r) => n + (r.score ?? 0), 0)} pts`,
  },
  { key: 'rate', header: 'Rate', main: false, hidden: true, cell: (p) => `$${p.rate}` },
]

let observers: { callback: IntersectionObserverCallback; disconnected: boolean }[] = []

beforeEach(() => {
  // Reduced motion: the panels of Columns and Density open and close at once
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: query.includes('reduce'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  observers = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      entry: { callback: IntersectionObserverCallback; disconnected: boolean }
      constructor(callback: IntersectionObserverCallback) {
        this.entry = { callback, disconnected: false }
        observers.push(this.entry)
      }
      observe() {}
      unobserve() {}
      disconnect() {
        this.entry.disconnected = true
      }
    },
  )
  Element.prototype.scrollIntoView = vi.fn()
})

/** Tells the live observers that the end of the list came into view. */
const reachEnd = () =>
  act(() => {
    for (const o of observers.filter((x) => !x.disconnected)) o.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
  })

const renderTable = (props: Partial<DataTableProps<Person>> = {}) =>
  render(<DataTable<Person> label="People" columns={COLUMNS} rows={PEOPLE} rowId={(p) => p.id} {...props} />)

const grid = () => screen.getByRole('grid', { name: 'People' })
/** The text of each body row, in order. */
const bodyRows = () =>
  within(grid())
    .getAllByRole('row')
    .filter((r) => r.hasAttribute('data-rid'))
const names = () => bodyRows().map((r) => within(r).getAllByRole('cell')[0]?.textContent)
const headers = () =>
  within(grid())
    .getAllByRole('columnheader')
    .map((h) => h.textContent)

/** A table whose search value lives in a state, as on a page. */
function Searchable(props: Partial<DataTableProps<Person>>) {
  const [value, setValue] = useState('')
  return (
    <DataTable<Person>
      label="People"
      columns={COLUMNS}
      rows={PEOPLE}
      rowId={(p) => p.id}
      search={{ value, onChange: setValue, searches: ['names', 'codes'] }}
      {...props}
    />
  )
}

describe('DataTable', () => {
  describe('columns and rows', () => {
    it('shows the main columns and a row per item, with the row count', () => {
      renderTable({ actions: <button type="button">Export</button> })

      expect(headers()).toEqual(['Name', 'Code', 'Score'])
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])
      expect(within(bodyRows()[1] as HTMLElement).getByText('12.5')).toBeInTheDocument()
      expect(screen.getByText('3 rows')).toBeInTheDocument()
      expect(grid()).toHaveAttribute('aria-rowcount', '4')
    })

    it('lets the page scroll: the toolbar and headings stick to the top, the totals to the bottom', () => {
      renderTable({ totals: true, search: { value: '', onChange: () => {} } })

      const area = screen.getByLabelText('People: arrow keys move between rows')
      expect(area).toHaveClass('overflow-x-clip')
      expect(area).not.toHaveClass('overflow-auto')
      expect(area.style.maxHeight).toBe('')
      expect(screen.getByRole('textbox').closest('.sticky')).toHaveClass('top-[var(--header-h,0px)]')
      expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveClass('sticky', 'top-[calc(var(--header-h,0px)+var(--table-tools,0px))]')
      expect(screen.getByText('3 people')).toHaveClass('sticky', 'bottom-[var(--table-foot,0px)]')
    })

    it('scrolls in its own area with a height', () => {
      renderTable({ maxHeight: 520, totals: true })

      const area = screen.getByLabelText('People: arrow keys move between rows')
      expect(area).toHaveClass('overflow-auto')
      expect(area.style.maxHeight).toBe('520px')
      expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveClass('top-0')
      expect(screen.getByText('3 people')).toHaveClass('bottom-0')
    })

    it('shows six placeholder rows and no data while loading', () => {
      renderTable({ loading: true, columnsMenu: true })

      expect(screen.queryByText('Grace Hopper')).not.toBeInTheDocument()
      expect(grid().querySelectorAll('tbody tr')).toHaveLength(6)
      expect(screen.queryByText(/rows$/)).not.toBeInTheDocument()
    })

    it('shows the error with a way to try again', () => {
      const onRetry = vi.fn()
      renderTable({ error: new Error('The people could not be loaded.'), onRetry })

      expect(screen.getByRole('alert')).toHaveTextContent('The people could not be loaded.')

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

      expect(onRetry).toHaveBeenCalledOnce()
    })

    it('shows the default empty state without rows, or the one the caller gives', () => {
      const { unmount } = renderTable({ rows: [] })
      expect(screen.getByRole('heading', { name: 'Nothing to show' })).toBeInTheDocument()
      expect(screen.getByText('There are no rows yet.')).toBeInTheDocument()
      unmount()

      renderTable({ rows: [], empty: <p>No people in this team</p> })
      expect(screen.getByText('No people in this team')).toBeInTheDocument()
      expect(screen.queryByText('Nothing to show')).not.toBeInTheDocument()
    })

    it('adds a totals row from the totals of the columns', () => {
      renderTable({ totals: true })

      const footer = grid().querySelector('tfoot') as HTMLElement
      expect(within(footer).getByText('3 people')).toBeInTheDocument()
      expect(within(footer).getByText('52.5 pts')).toBeInTheDocument()
    })

    it('opens a row on click, but not when its row action is pressed', () => {
      const onRowClick = vi.fn()
      const onEdit = vi.fn()
      renderTable({
        onRowClick,
        rowActions: (p) => (
          <button type="button" onClick={() => onEdit(p.id)}>
            Edit {p.name}
          </button>
        ),
      })

      fireEvent.click(screen.getByText('Ada Lovelace'))
      expect(onRowClick).toHaveBeenCalledWith(PEOPLE[1])

      fireEvent.click(screen.getByRole('button', { name: 'Edit Alan Turing' }))
      expect(onEdit).toHaveBeenCalledWith(3)
      expect(onRowClick).toHaveBeenCalledOnce()
    })
  })

  describe('sorting', () => {
    it('sorts up, then down, then back to the original order, with empty values last', () => {
      renderTable()
      const heading = () => screen.getByRole('columnheader', { name: /Score/ })

      fireEvent.click(screen.getByRole('button', { name: 'Sort by Score' }))
      expect(heading()).toHaveAttribute('aria-sort', 'ascending')
      expect(names()).toEqual(['Ada Lovelace', 'Grace Hopper', 'Alan Turing'])

      fireEvent.click(screen.getByRole('button', { name: 'Sort by Score' }))
      expect(heading()).toHaveAttribute('aria-sort', 'descending')
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])

      fireEvent.click(screen.getByRole('button', { name: 'Sort by Score' }))
      expect(heading()).not.toHaveAttribute('aria-sort')
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])
    })

    it('sorts text alphabetically and offers no sort on a column without a sort value', () => {
      renderTable()

      fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }))

      expect(names()).toEqual(['Ada Lovelace', 'Alan Turing', 'Grace Hopper'])
      expect(screen.queryByRole('button', { name: 'Sort by Code' })).not.toBeInTheDocument()
    })

    it('leaves the sort to the caller when it passes onSort', () => {
      const onSort = vi.fn()
      const columns = COLUMNS.map((c) => (c.key === 'code' ? { ...c, sortable: true } : c))
      renderTable({ columns, sort: { key: 'name', dir: -1 }, onSort })

      expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending')
      // The rows stay in the order the caller gave
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])

      fireEvent.click(screen.getByRole('button', { name: 'Sort by Code' }))

      expect(onSort).toHaveBeenCalledWith('code')
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])
    })
  })

  describe('search', () => {
    it('keeps the rows whose searchable columns hold every word, and shows how many match', () => {
      render(<Searchable />)
      const input = screen.getByRole('textbox', { name: 'Search names and codes' })

      fireEvent.change(input, { target: { value: 'a' } })
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])

      fireEvent.change(input, { target: { value: '  ALAN   e003 ' } })
      expect(names()).toEqual(['Alan Turing'])
      expect(screen.getByText('of 3')).toHaveTextContent('1 of 3')
      expect(grid()).toHaveAttribute('aria-rowcount', '2')
    })

    it('says when nothing matches and clears the search from there', () => {
      render(<Searchable />)
      fireEvent.change(screen.getByRole('textbox', { name: 'Search names and codes' }), { target: { value: 'hopper lovelace' } })

      expect(screen.getByRole('heading', { name: 'No rows match' })).toBeInTheDocument()
      expect(screen.getByText('Nothing matches “hopper lovelace”.')).toBeInTheDocument()
      expect(bodyRows()).toHaveLength(0)

      // The search field has its own clear button; the empty state's comes after it
      fireEvent.click(screen.getAllByRole('button', { name: 'Clear search' })[1] as HTMLElement)

      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])
      expect(screen.getByRole('textbox', { name: 'Search names and codes' })).toHaveValue('')
    })

    it('totals only the rows that match', () => {
      render(<Searchable totals />)

      fireEvent.change(screen.getByRole('textbox', { name: 'Search names and codes' }), { target: { value: 'grace' } })

      const footer = grid().querySelector('tfoot') as HTMLElement
      expect(within(footer).getByText('1 people')).toBeInTheDocument()
      expect(within(footer).getByText('40 pts')).toBeInTheDocument()
    })
  })

  describe('selection', () => {
    it('ticks rows and shows the batch bar with the selected rows', () => {
      const bulk = vi.fn((selected: readonly Person[]) => <span>Bulk on {selected.map((p) => p.name).join(', ')}</span>)
      renderTable({ selectable: true, bulkActions: bulk })
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }))

      const bar = screen.getByRole('toolbar', { name: 'Actions on the selected rows' })
      expect(bar).toHaveTextContent('1 selected')
      expect(within(bar).getByText('Bulk on Ada Lovelace')).toBeInTheDocument()
      expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'true')
      expect(bodyRows()[0]).toHaveAttribute('aria-selected', 'false')
      expect(screen.getByRole('checkbox', { name: 'Select every row' })).toHaveAttribute('aria-checked', 'mixed')
    })

    it('ticks a range with Shift, selects all, and cancels', () => {
      renderTable({ selectable: true })

      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }))
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 3' }), { shiftKey: true })

      expect(screen.getByRole('toolbar')).toHaveTextContent('3 selected')
      expect(screen.getByRole('checkbox', { name: 'Clear the selection' })).toHaveAttribute('aria-checked', 'true')
      expect(screen.queryByRole('button', { name: /Select all/ })).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }))
      expect(screen.getByRole('toolbar')).toHaveTextContent('2 selected')

      fireEvent.click(screen.getByRole('button', { name: 'Select all 3' }))
      expect(screen.getByRole('toolbar')).toHaveTextContent('3 selected')

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
      expect(screen.getByRole('checkbox', { name: 'Select every row' })).toHaveAttribute('aria-checked', 'false')
    })

    it('selects every row from the heading, and clears them again', () => {
      renderTable({ selectable: true })

      fireEvent.click(screen.getByRole('checkbox', { name: 'Select every row' }))
      expect(screen.getByRole('toolbar')).toHaveTextContent('3 selected')

      fireEvent.click(screen.getByRole('checkbox', { name: 'Clear the selection' }))
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    })

    it('lets the batch actions clear the selection', () => {
      renderTable({
        selectable: true,
        bulkActions: (selected, clear) => (
          <button type="button" onClick={clear}>
            Export {selected.length}
          </button>
        ),
      })
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select every row' }))

      fireEvent.click(screen.getByRole('button', { name: 'Export 3' }))

      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    })

    it('drops a selected row that leaves the list', () => {
      const { rerender } = renderTable({ selectable: true })
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }))
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }))
      expect(screen.getByRole('toolbar')).toHaveTextContent('2 selected')

      rerender(<DataTable<Person> label="People" columns={COLUMNS} rows={PEOPLE.slice(1)} rowId={(p) => p.id} selectable />)

      expect(screen.getByRole('toolbar')).toHaveTextContent('1 selected')
    })
  })

  describe('keyboard', () => {
    const scroller = () => screen.getByLabelText('People: arrow keys move between rows')

    it('moves between rows with the arrow keys, Home and End, and opens the row with Enter', () => {
      const onRowClick = vi.fn()
      renderTable({ onRowClick })
      act(() => scroller().focus())

      fireEvent.keyDown(scroller(), { key: 'Enter' })
      expect(onRowClick).toHaveBeenLastCalledWith(PEOPLE[0])

      fireEvent.keyDown(scroller(), { key: 'ArrowDown' })
      fireEvent.keyDown(scroller(), { key: 'Enter' })
      expect(onRowClick).toHaveBeenLastCalledWith(PEOPLE[1])

      fireEvent.keyDown(scroller(), { key: 'End' })
      fireEvent.keyDown(scroller(), { key: 'ArrowDown' })
      fireEvent.keyDown(scroller(), { key: 'Enter' })
      expect(onRowClick).toHaveBeenLastCalledWith(PEOPLE[2])

      fireEvent.keyDown(scroller(), { key: 'ArrowUp' })
      fireEvent.keyDown(scroller(), { key: 'Enter' })
      expect(onRowClick).toHaveBeenLastCalledWith(PEOPLE[1])

      fireEvent.keyDown(scroller(), { key: 'Home' })
      fireEvent.keyDown(scroller(), { key: 'Enter' })
      expect(onRowClick).toHaveBeenLastCalledWith(PEOPLE[0])
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    })

    it('ticks the active row with Space and clears the selection with Escape', () => {
      renderTable({ selectable: true })
      act(() => scroller().focus())

      fireEvent.keyDown(scroller(), { key: 'ArrowDown' })
      fireEvent.keyDown(scroller(), { key: ' ' })

      expect(screen.getByRole('toolbar')).toHaveTextContent('1 selected')
      expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'true')

      fireEvent.keyDown(scroller(), { key: ' ' })
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()

      fireEvent.keyDown(scroller(), { key: ' ' })
      fireEvent.keyDown(scroller(), { key: 'Escape' })
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    })

    it('leaves the keys of a control inside the table to the control', () => {
      const onRowClick = vi.fn()
      renderTable({
        onRowClick,
        rowActions: (p) => (
          <button type="button" onClick={() => {}}>
            Edit {p.name}
          </button>
        ),
      })
      act(() => scroller().focus())

      fireEvent.keyDown(screen.getByRole('button', { name: 'Edit Grace Hopper' }), { key: 'Enter' })

      expect(onRowClick).not.toHaveBeenCalled()
    })
  })

  describe('columns menu', () => {
    const openColumns = () => fireEvent.click(screen.getByRole('button', { name: /^Columns/ }))

    it('shows a hidden optional column and keeps main columns locked on', () => {
      renderTable({ columnsMenu: true })
      openColumns()
      const panel = screen.getByRole('dialog', { name: 'Columns' })

      expect(within(panel).getAllByLabelText('Always shown')).toHaveLength(3)
      expect(within(panel).getByRole('switch', { name: 'Show Rate' })).toHaveAttribute('aria-checked', 'false')

      fireEvent.click(within(panel).getByRole('switch', { name: 'Show Rate' }))

      expect(headers()).toEqual(['Name', 'Code', 'Score', 'Rate'])
      expect(screen.getByText('$70')).toBeInTheDocument()
    })

    it('counts the hidden optional columns on the button', () => {
      renderTable({ columnsMenu: true })
      expect(screen.getByRole('button', { name: /Columns/ })).toHaveTextContent(/^Columns1$/)

      openColumns()
      fireEvent.click(screen.getByRole('switch', { name: 'Show Rate' }))

      expect(screen.getByRole('button', { name: /Columns/ })).toHaveTextContent(/^Columns$/)
    })

    it('moves columns with the arrows and resets them', () => {
      renderTable({ columnsMenu: true })
      openColumns()
      expect(screen.getByRole('button', { name: 'Move Name up' })).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByRole('button', { name: 'Move Rate down' })).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByRole('button', { name: /Reset columns/ })).toBeDisabled()

      fireEvent.click(screen.getByRole('button', { name: 'Move Score up' }))
      expect(headers()).toEqual(['Name', 'Score', 'Code'])

      fireEvent.click(screen.getByRole('button', { name: 'Move Name down' }))
      expect(headers()).toEqual(['Score', 'Name', 'Code'])

      fireEvent.click(screen.getByRole('button', { name: /Reset columns/ }))
      expect(headers()).toEqual(['Name', 'Code', 'Score'])
      expect(screen.getByRole('button', { name: /Reset columns/ })).toBeDisabled()
    })

    it('keeps the focus on a move arrow that reaches the end of the list', () => {
      renderTable({ columnsMenu: true })
      openColumns()
      const up = screen.getByRole('button', { name: 'Move Code up' })
      up.focus()

      fireEvent.click(up)

      expect(headers()).toEqual(['Code', 'Name', 'Score'])
      expect(up).toHaveFocus()
      expect(up).toHaveAttribute('aria-disabled', 'true')
      fireEvent.click(up)
      expect(headers()).toEqual(['Code', 'Name', 'Score'])
    })

    it('remembers the columns in the browser under the storage key', () => {
      const { unmount } = renderTable({ columnsMenu: true, storageKey: 'people' })
      openColumns()
      fireEvent.click(screen.getByRole('switch', { name: 'Show Rate' }))
      fireEvent.click(screen.getByRole('button', { name: 'Move Code up' }))
      unmount()

      renderTable({ columnsMenu: true, storageKey: 'people' })

      expect(headers()).toEqual(['Code', 'Name', 'Score', 'Rate'])
    })

    it('ignores broken saved settings and columns that no longer exist', () => {
      localStorage.setItem('drawingbook.table.broken', '{not json')
      const { unmount } = renderTable({ storageKey: 'broken' })
      expect(headers()).toEqual(['Name', 'Code', 'Score'])
      unmount()

      localStorage.setItem('drawingbook.table.old', JSON.stringify({ order: ['gone', 'score', 'name'] }))
      renderTable({ storageKey: 'old' })
      expect(headers()).toEqual(['Score', 'Name', 'Code'])
    })

    it('puts a column added since the settings were saved after the column before it', () => {
      localStorage.setItem('drawingbook.table.added', JSON.stringify({ order: ['name', 'score'] }))
      renderTable({ storageKey: 'added' })
      expect(headers()).toEqual(['Name', 'Code', 'Score'])
    })
  })

  describe('density', () => {
    it('changes the row height and passes it to the cells', () => {
      const columns: DataColumn<Person>[] = [{ key: 'name', header: 'Name', cell: (p, { density }) => `${p.name} (${density})` }]
      renderTable({ columns, density: true })
      expect(screen.getByText('Grace Hopper (default)')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Density' }))
      const group = screen.getByRole('radiogroup', { name: 'Row height' })
      expect(within(group).getByRole('radio', { name: /Default/ })).toHaveAttribute('aria-checked', 'true')

      fireEvent.click(within(group).getByRole('radio', { name: /Compact/ }))

      expect(screen.getByText('Grace Hopper (compact)')).toBeInTheDocument()
      expect(screen.getByText('Grace Hopper (compact)').closest('td')).toHaveStyle({ height: '40px' })
      expect(screen.getByRole('button', { name: 'Density' })).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('resizing and reordering', () => {
    it('resizes a column with the arrow keys down to its minimum, and resets it on double-click', () => {
      const columns = COLUMNS.map((c) => (c.key === 'code' ? { ...c, width: 100, minWidth: 90 } : c))
      renderTable({ columns, resizable: true })
      const edge = screen.getByRole('separator', { name: 'Resize Code' })
      expect(edge).toHaveAttribute('aria-valuenow', '100')

      fireEvent.keyDown(edge, { key: 'ArrowRight' })
      expect(edge).toHaveAttribute('aria-valuenow', '110')

      fireEvent.keyDown(edge, { key: 'ArrowLeft' })
      fireEvent.keyDown(edge, { key: 'ArrowLeft' })
      fireEvent.keyDown(edge, { key: 'ArrowLeft' })
      expect(edge).toHaveAttribute('aria-valuenow', '90')

      fireEvent.doubleClick(edge)
      expect(edge).toHaveAttribute('aria-valuenow', '100')
    })

    it('resizes a column by dragging its edge', () => {
      renderTable({ resizable: true })
      const edge = screen.getByRole('separator', { name: 'Resize Name' })

      fireEvent.pointerDown(edge, { clientX: 100 })
      fireEvent.pointerMove(window, { clientX: 140 })
      fireEvent.pointerUp(window)
      fireEvent.pointerMove(window, { clientX: 400 })

      expect(edge).toHaveAttribute('aria-valuenow', '200')
    })

    it('moves a column by dragging its heading onto another', () => {
      renderTable({ reorderable: true })
      const dataTransfer = { setData: vi.fn(), effectAllowed: '' }
      const heading = (name: string) => screen.getByRole('columnheader', { name: new RegExp(name) })

      fireEvent.dragStart(heading('Score'), { dataTransfer })
      fireEvent.dragOver(heading('Name'), { dataTransfer })
      fireEvent.drop(heading('Name'), { dataTransfer })

      expect(headers()).toEqual(['Score', 'Name', 'Code'])
      expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'score')
    })
  })

  describe('sections', () => {
    // Ada and Alan are in A, Grace in G; the rows come in section order
    const inOrder = [PEOPLE[1]!, PEOPLE[2]!, PEOPLE[0]!]
    const byLetter = (p: Person) => ({ key: p.name[0]!, label: `Letter ${p.name[0]}` })
    const sections = () =>
      within(grid())
        .getAllByRole('row')
        .filter((r) => !r.hasAttribute('data-rid') && r.closest('tbody'))
        .map((r) => r.textContent)

    it('starts each section with a heading that counts its rows', () => {
      renderTable({ rows: inOrder, group: byLetter })

      expect(sections()).toEqual(['Letter A2 rows', 'Letter G1 row'])
      const body = within(grid()).getAllByRole('row').slice(1)
      expect(body.map((r) => (r.hasAttribute('data-rid') ? within(r).getAllByRole('cell')[0]?.textContent : r.textContent))).toEqual([
        'Letter A2 rows',
        'Ada Lovelace',
        'Alan Turing',
        'Letter G1 row',
        'Grace Hopper',
      ])
    })

    it('folds a section with a click on its heading', () => {
      renderTable({ rows: inOrder, group: byLetter, collapsibleSections: true })

      fireEvent.click(screen.getByRole('button', { name: /^Letter A/ }))

      expect(names()).toEqual(['Grace Hopper'])
      expect(screen.getByRole('button', { name: /^Letter A/ })).toHaveAttribute('aria-expanded', 'false')
      expect(sections()).toEqual(['Letter A2 rows', 'Letter G1 row'])

      fireEvent.click(screen.getByRole('button', { name: /^Letter A/ }))
      expect(names()).toEqual(['Ada Lovelace', 'Alan Turing', 'Grace Hopper'])
    })

    it('shows the totals of a foldable section in its heading, with the count named by the caller', () => {
      renderTable({ rows: inOrder, group: byLetter, collapsibleSections: true, totals: true, sectionCount: (n) => `${n} people` })

      const heading = screen.getByRole('button', { name: /^Letter A/ }).closest('tr') as HTMLElement
      expect(within(heading).getByText('2 people')).toBeInTheDocument()
      expect(within(heading).getByText('12.5 pts')).toBeInTheDocument()
    })

    it('does not count a folded section against the rows drawn at a time', () => {
      renderTable({ rows: inOrder, group: byLetter, collapsibleSections: true, infinite: 1 })

      fireEvent.click(screen.getByRole('button', { name: /^Letter A/ }))

      expect(names()).toEqual(['Grace Hopper'])
      expect(sections()).toEqual(['Letter A2 rows', 'Letter G1 row'])
    })

    it('counts the rows of a section that are not drawn yet', () => {
      renderTable({ rows: inOrder, group: byLetter, infinite: 1 })

      expect(names()).toEqual(['Ada Lovelace'])
      expect(sections()).toEqual(['Letter A2 rows'])
    })
  })

  describe('rows under a row', () => {
    // Ada has two rows under her: her two projects
    const UNDER: Person[] = [
      { id: 21, name: 'Portal', code: 'P1', score: 10, rate: 0 },
      { id: 22, name: 'Kiosk', code: 'P2', score: 2.5, rate: 0 },
    ]
    const expandable = { rows: (p: Person) => (p.id === 2 ? UNDER : null), label: (p: Person) => `${p.name}'s projects` }

    it('starts folded and opens and folds with the button in the first cell', () => {
      renderTable({ expandable })

      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])
      fireEvent.click(screen.getByRole('button', { name: "Show Ada Lovelace's projects" }))

      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Portal', 'Kiosk', 'Alan Turing'])
      const ada = bodyRows()[1]!
      expect(ada).toHaveAttribute('aria-expanded', 'true')
      expect(bodyRows()[2]).toHaveAttribute('aria-level', '2')

      fireEvent.click(screen.getByRole('button', { name: "Hide Ada Lovelace's projects" }))
      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Alan Turing'])
    })

    it('opens with Right and folds with Left; Left on a row under it goes back to it', () => {
      renderTable({ expandable })
      const scroller = screen.getByLabelText('People: arrow keys move between rows')
      fireEvent.focus(scroller)
      fireEvent.keyDown(scroller, { key: 'ArrowDown' })

      fireEvent.keyDown(scroller, { key: 'ArrowRight' })
      expect(names()).toContain('Portal')

      fireEvent.keyDown(scroller, { key: 'ArrowDown' })
      fireEvent.keyDown(scroller, { key: 'ArrowLeft' })
      expect(names()).toContain('Portal')
      fireEvent.keyDown(scroller, { key: 'ArrowLeft' })
      expect(names()).not.toContain('Portal')
    })

    it('finds a row under a row and opens it to show only the rows that match', () => {
      render(<Searchable expandable={expandable} />)

      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'kiosk' } })

      expect(names()).toEqual(['Ada Lovelace', 'Kiosk'])
    })

    it('uses the folded sections and open rows of the caller', () => {
      const onRows = vi.fn()
      const onSections = vi.fn()
      renderTable({ expandable, fold: { sections: new Set(), onSections, rows: new Set(['2']), onRows } })

      expect(names()).toEqual(['Grace Hopper', 'Ada Lovelace', 'Portal', 'Kiosk', 'Alan Turing'])
      fireEvent.click(screen.getByRole('button', { name: "Hide Ada Lovelace's projects" }))
      expect(onRows).toHaveBeenCalledWith(new Set())
    })
  })

  describe('loading more rows', () => {
    const many = Array.from({ length: 5 }, (_, i): Person => ({ id: i + 1, name: `Person ${i + 1}`, code: `E${i}`, score: i, rate: 1 }))

    it('keeps the status line at the bottom of the window while the page scrolls', () => {
      renderTable({ rows: many, infinite: 2 })
      expect(screen.getByText(/^Showing/).parentElement!.parentElement).toHaveClass('sticky', 'bottom-0')
    })

    it('draws a chunk at a time, by button or when the end comes into view', () => {
      renderTable({ rows: many, infinite: 2 })
      expect(names()).toEqual(['Person 1', 'Person 2'])
      expect(screen.getByText(/^Showing/)).toHaveTextContent('Showing 2 of 5')

      fireEvent.click(screen.getByRole('button', { name: 'Load 2 more' }))
      expect(bodyRows()).toHaveLength(4)

      reachEnd()
      expect(bodyRows()).toHaveLength(5)
      expect(screen.getByText('End of the list')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^Load/ })).not.toBeInTheDocument()
    })

    it('says how many of the matching rows are drawn while searching', () => {
      render(<Searchable rows={many} infinite={2} />)

      fireEvent.change(screen.getByRole('textbox', { name: 'Search names and codes' }), { target: { value: 'person' } })

      expect(screen.getByText(/^Showing/)).toHaveTextContent('Showing 2 of 5 (from 5)')
    })

    it('asks the server for the next chunk and shows placeholders while it comes', () => {
      const onLoadMore = vi.fn()
      const { rerender } = renderTable({ rows: many.slice(0, 2), onLoadMore, hasMore: true, totalCount: 5000 })
      expect(screen.getByText(/^Showing/)).toHaveTextContent('Showing 2 of 5,000')

      fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
      expect(onLoadMore).toHaveBeenCalledOnce()

      reachEnd()
      expect(onLoadMore).toHaveBeenCalledTimes(2)

      rerender(
        <DataTable<Person>
          label="People"
          columns={COLUMNS}
          rows={many.slice(0, 2)}
          rowId={(p) => p.id}
          onLoadMore={onLoadMore}
          hasMore
          loadingMore
          totalCount={5000}
        />,
      )
      expect(grid().querySelectorAll('tbody tr')).toHaveLength(5)
      // While a chunk comes, neither the button nor the end of the list asks again
      fireEvent.click(screen.getByRole('button', { name: /Load more/ }))
      reachEnd()
      expect(onLoadMore).toHaveBeenCalledTimes(2)

      rerender(<DataTable<Person> label="People" columns={COLUMNS} rows={many} rowId={(p) => p.id} onLoadMore={onLoadMore} hasMore={false} totalCount={5} />)
      expect(names()).toHaveLength(5)
      expect(screen.getByText('End of the list')).toBeInTheDocument()
    })

    it('loads the next chunk when the arrow keys pass the last row', () => {
      const onLoadMore = vi.fn()
      renderTable({ rows: many.slice(0, 2), onLoadMore, hasMore: true })
      const scroller = screen.getByLabelText('People: arrow keys move between rows')
      act(() => scroller.focus())

      fireEvent.keyDown(scroller, { key: 'ArrowDown' })
      expect(onLoadMore).not.toHaveBeenCalled()

      fireEvent.keyDown(scroller, { key: 'ArrowDown' })
      expect(onLoadMore).toHaveBeenCalledOnce()
    })

    it('shows the loaded count without a total from the server', () => {
      renderTable({ rows: many.slice(0, 2), onLoadMore: () => {}, hasMore: true })

      expect(screen.getByText(/^Showing/)).toHaveTextContent('Showing 2 of …')
    })
  })
})
