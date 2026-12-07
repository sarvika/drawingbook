import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import { setShortcutsOpen, useFoldAll } from '../lib/shortcutHelp'
import { Tabs } from './ui'
import ShortcutsDialog, { useGlobalShortcuts } from './ShortcutsDialog'

const press = vi.fn()

function Page() {
  useGlobalShortcuts()
  return (
    <>
      <button data-shortcut="filters" onClick={() => press('filters')}>Filters</button>
      <button data-shortcut="sort" onClick={() => press('sort')}>Sort</button>
      <button data-shortcut="columns" onClick={() => press('columns')}>Columns</button>
      <input aria-label="Search" />
      <ShortcutsDialog />
    </>
  )
}

beforeEach(() => {
  press.mockClear()
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }))
  // The buttons have no layout in jsdom; the keys only press a shown control
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList)
})

afterEach(() => {
  act(() => setShortcutsOpen(false))
  vi.restoreAllMocks()
})

describe('filter, sort and column keys', () => {
  it('F, S and C press the Filters, Sort & group and Columns buttons', () => {
    renderWithProviders(<Page />)

    fireEvent.keyDown(document.body, { key: 'f' })
    fireEvent.keyDown(document.body, { key: 'S' })
    fireEvent.keyDown(document.body, { key: 'c' })

    expect(press.mock.calls.map((c) => c[0])).toEqual(['filters', 'sort', 'columns'])
  })

  it('do nothing while a field is typed in or with a modifier key', () => {
    renderWithProviders(<Page />)

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'f' })
    fireEvent.keyDown(document.body, { key: 'f', ctrlKey: true })
    fireEvent.keyDown(document.body, { key: 'C', shiftKey: true })
    expect(press).not.toHaveBeenCalled()
  })

  it('are listed in the shortcuts dialog with Esc', () => {
    renderWithProviders(<Page />)

    act(() => setShortcutsOpen(true))

    expect(screen.getByText('Open the filters')).toBeInTheDocument()
    expect(screen.getByText('Open sort and group')).toBeInTheDocument()
    expect(screen.getByText('Open the columns')).toBeInTheDocument()
    expect(screen.getByText('Close a dialog or menu; with none open, clear the filters')).toBeInTheDocument()
  })
})

/** A part of the page with sections, open or closed as a whole. */
function Sections() {
  const [open, setOpen] = useState(false)
  useFoldAll({ expand: () => setOpen(true), collapse: () => setOpen(false) })
  return <p>{open ? 'Sections open' : 'Sections closed'}</p>
}

describe('expand and collapse all', () => {
  it('Shift+Down expands and Shift+Up collapses every section of the page', () => {
    renderWithProviders(<><Page /><Sections /></>)

    fireEvent.keyDown(document.body, { key: 'ArrowDown', shiftKey: true })
    expect(screen.getByText('Sections open')).toBeInTheDocument()

    fireEvent.keyDown(document.body, { key: 'ArrowUp', shiftKey: true })
    expect(screen.getByText('Sections closed')).toBeInTheDocument()
  })

  it('leaves the keys alone while typing, while a dialog is open, and on a page without sections', () => {
    const { unmount } = renderWithProviders(<><Page /><Sections /></>)

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'ArrowDown', shiftKey: true })
    expect(screen.getByText('Sections closed')).toBeInTheDocument()

    act(() => setShortcutsOpen(true))
    fireEvent.keyDown(document.body, { key: 'ArrowDown', shiftKey: true })
    expect(screen.getByText('Sections closed')).toBeInTheDocument()
    act(() => setShortcutsOpen(false))
    unmount()

    renderWithProviders(<Page />)
    // Not taken, so the page still scrolls or selects as usual
    expect(fireEvent.keyDown(document.body, { key: 'ArrowDown', shiftKey: true })).toBe(true)
  })

  it('are listed in the shortcuts dialog', () => {
    renderWithProviders(<Page />)

    act(() => setShortcutsOpen(true))

    expect(screen.getByText('Expand sections, one level at a time')).toBeInTheDocument()
    expect(screen.getByText('Collapse sections, one level at a time')).toBeInTheDocument()
  })
})

/** The page's tabs, with a second tab list inside the first tab. */
function PageTabs() {
  const [tab, setTab] = useState<'one' | 'two' | 'off' | 'three'>('one')
  const [inner, setInner] = useState<'a' | 'b'>('a')
  return (
    <>
      <Tabs
        label="Section"
        value={tab}
        onChange={setTab}
        options={[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }, { value: 'off', label: 'Off', disabled: true }, { value: 'three', label: 'Three' }]}
      />
      <Tabs label="Inner" value={inner} onChange={setInner} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />
    </>
  )
}

const selectedTab = (list: string) =>
  screen.getByRole('tablist', { name: list }).querySelector('[aria-selected="true"]')?.textContent

describe('page tabs', () => {
  it('Alt+Right and Alt+Left move through the top tabs of the page, skipping unavailable ones and going round', () => {
    renderWithProviders(<><Page /><PageTabs /></>)

    fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true })
    expect(selectedTab('Section')).toBe('Two')
    fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true })
    expect(selectedTab('Section')).toBe('Three')
    fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true })
    expect(selectedTab('Section')).toBe('One')
    fireEvent.keyDown(document.body, { key: 'ArrowLeft', altKey: true })
    expect(selectedTab('Section')).toBe('Three')
    expect(selectedTab('Inner')).toBe('A')
  })

  it('leaves the keys alone while typing, while a dialog is open, and on a page without tabs', () => {
    const { unmount } = renderWithProviders(<><Page /><PageTabs /></>)

    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'ArrowRight', altKey: true })
    fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true, shiftKey: true })
    expect(selectedTab('Section')).toBe('One')

    act(() => setShortcutsOpen(true))
    fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true })
    expect(selectedTab('Section')).toBe('One')
    act(() => setShortcutsOpen(false))
    unmount()

    renderWithProviders(<Page />)
    // Not taken, so the browser keeps Alt+Left and Alt+Right for back and forward
    expect(fireEvent.keyDown(document.body, { key: 'ArrowLeft', altKey: true })).toBe(true)
  })

  it('are listed in the shortcuts dialog', () => {
    renderWithProviders(<Page />)

    act(() => setShortcutsOpen(true))

    expect(screen.getByText('Previous tab of the page')).toBeInTheDocument()
    expect(screen.getByText('Next tab of the page')).toBeInTheDocument()
  })
})
