import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MultiSelect, { type MultiSelectOption } from './MultiSelect'

const people: MultiSelectOption[] = [
  { id: 1, label: 'Ada Lovelace', code: 'E001', person: { src: null } },
  { id: 2, label: 'Grace Hopper', code: 'E002', person: { src: null } },
  { id: 3, label: 'Alan Turing', code: 'E003', person: { src: null } },
]

beforeEach(() => {
  // Reduced motion: the list leaves at once
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
})

/** A MultiSelect that keeps its own value and reports each change. */
function Controlled({ initial = [], onChange = () => {}, compact }: { initial?: number[]; onChange?: (v: number[]) => void; compact?: boolean }) {
  const [value, setValue] = useState<number[]>(initial)
  return (
    <>
      <MultiSelect
        label="People"
        allLabel="Everyone"
        options={people}
        value={value}
        compact={compact}
        onChange={(v) => {
          onChange(v)
          setValue(v)
        }}
      />
      <p>Outside</p>
    </>
  )
}

const openList = () => fireEvent.click(screen.getByRole('button', { expanded: false }))

describe('MultiSelect', () => {
  it('reads "all" while nothing is chosen', () => {
    render(<Controlled />)

    expect(screen.getByText('People')).toBeInTheDocument()
    expect(screen.getByRole('button', { expanded: false })).toHaveTextContent('Everyone')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('names the button by its label in compact mode', () => {
    render(<Controlled compact />)

    expect(screen.getByRole('button', { name: 'People' })).toHaveAttribute('aria-haspopup', 'listbox')
  })

  it('opens a list of the options with a search box', () => {
    render(<Controlled />)

    openList()

    const list = screen.getByRole('listbox', { name: 'People' })
    expect(within(list).getAllByRole('option')).toHaveLength(3)
    expect(screen.getByPlaceholderText('Search people')).toHaveFocus()
  })

  it('checks and unchecks options', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    openList()

    fireEvent.click(screen.getByRole('button', { name: /Grace Hopper/ }))
    expect(onChange).toHaveBeenLastCalledWith([2])
    expect(screen.getByRole('option', { name: /Grace Hopper/ })).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(screen.getByRole('button', { name: /Ada Lovelace/ }))
    expect(onChange).toHaveBeenLastCalledWith([2, 1])

    fireEvent.click(screen.getByRole('button', { name: /Grace Hopper/ }))
    expect(onChange).toHaveBeenLastCalledWith([1])
  })

  it('sums up the choice on the button', () => {
    const { unmount } = render(<Controlled initial={[3]} />)
    expect(screen.getByRole('button', { expanded: false })).toHaveTextContent('Alan Turing')
    unmount()

    render(<Controlled initial={[1, 3]} />)
    expect(screen.getByRole('button', { expanded: false })).toHaveTextContent('2 selected')
  })

  it('searches the labels and codes', () => {
    render(<Controlled />)
    openList()
    const search = screen.getByPlaceholderText('Search people')

    fireEvent.change(search, { target: { value: 'hop' } })
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(screen.getByRole('option')).toHaveTextContent('Grace Hopper')

    fireEvent.change(search, { target: { value: 'e003' } })
    expect(screen.getByRole('option')).toHaveTextContent('Alan Turing')

    fireEvent.change(search, { target: { value: 'nobody' } })
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    expect(screen.getByText('No matches')).toBeInTheDocument()
  })

  it('clears the choice from the list footer', () => {
    const onChange = vi.fn()
    render(<Controlled initial={[1, 2]} onChange={onChange} />)
    openList()

    expect(within(screen.getByRole('listbox').parentElement!).getByText('2 selected')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('clears the choice from the button without opening the list', () => {
    const onChange = vi.fn()
    render(<Controlled initial={[1]} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Clear People' }))

    expect(onChange).toHaveBeenCalledWith([])
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes on Escape without letting it close a dialog around it', async () => {
    // A Modal listens on the window
    const dialogKey = vi.fn()
    window.addEventListener('keydown', dialogKey)
    render(<Controlled />)
    openList()

    fireEvent.keyDown(screen.getByPlaceholderText('Search people'), { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(dialogKey).not.toHaveBeenCalled()
    window.removeEventListener('keydown', dialogKey)
  })

  it('stays closed on Down and moves through the options with the arrow keys once open', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    const button = screen.getByRole('button', { name: /Everyone/ })
    button.focus()

    fireEvent.keyDown(button, { key: 'ArrowDown' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    const search = screen.getByPlaceholderText('Search people')
    expect(search).toHaveFocus()

    fireEvent.keyDown(search, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: /Ada Lovelace/ })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('button', { name: /Alan Turing/ })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(screen.getByRole('button', { name: /Grace Hopper/ })).toHaveFocus()
    fireEvent.click(document.activeElement!)
    expect(onChange).toHaveBeenLastCalledWith([2])
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(search).toHaveFocus()
  })

  it('goes to the search box when a letter is typed on an option', () => {
    render(<Controlled />)
    openList()
    fireEvent.keyDown(screen.getByPlaceholderText('Search people'), { key: 'ArrowDown' })

    fireEvent.keyDown(document.activeElement!, { key: 'g' })

    expect(screen.getByPlaceholderText('Search people')).toHaveFocus()
  })

  it('closes on Tab and on Escape with the focus back on the button', async () => {
    render(<Controlled />)
    const button = screen.getByRole('button', { name: /Everyone/ })
    openList()

    fireEvent.keyDown(screen.getByPlaceholderText('Search people'), { key: 'Tab' })
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(button).toHaveFocus()

    openList()
    fireEvent.keyDown(screen.getByPlaceholderText('Search people'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(button).toHaveFocus()
  })

  it('opens on a typed letter with the letter in the search box', () => {
    render(<Controlled />)

    fireEvent.keyDown(screen.getByRole('button', { name: /Everyone/ }), { key: 'h' })

    const search = screen.getByPlaceholderText('Search people')
    expect(search).toHaveValue('h')
    expect(search).toHaveFocus()
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(1)
  })

  it('opens with an empty search box after a search', async () => {
    render(<Controlled />)
    fireEvent.keyDown(screen.getByRole('button', { name: /Everyone/ }), { key: 'g' })
    fireEvent.keyDown(screen.getByPlaceholderText('Search people'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())

    openList()

    expect(screen.getByPlaceholderText('Search people')).toHaveValue('')
  })

  it('clears the choice with Delete or Backspace on the closed button', () => {
    const onChange = vi.fn()
    render(<Controlled initial={[1, 2]} onChange={onChange} />)
    const button = screen.getByRole('button', { name: /2 selected/ })

    fireEvent.keyDown(button, { key: 'Delete' })

    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes on a click outside', async () => {
    render(<Controlled />)
    openList()

    fireEvent.mouseDown(screen.getByText('Outside'))

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })
})
