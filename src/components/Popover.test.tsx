import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Popover from './Popover'
import { Select } from './ui'

/** A matchMedia where the reduced-motion query matches when `reduced` is true. */
const stubReducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: reduced, addEventListener: () => {}, removeEventListener: () => {} }))

/** A toolbar button with its panel, as the app uses it. */
function Harness({ onClose = () => {}, initiallyOpen = true }: { onClose?: () => void; initiallyOpen?: boolean }) {
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(initiallyOpen)
  return (
    <>
      <button ref={anchor} type="button" onClick={() => setOpen((o) => !o)}>
        Filters
      </button>
      <p>Page text</p>
      <Popover
        open={open}
        onClose={() => {
          onClose()
          setOpen(false)
        }}
        anchor={anchor}
        label="Filter the list"
      >
        <button type="button">Inside</button>
        <button type="button" disabled>Off</button>
        <button type="button">Last</button>
      </Popover>
    </>
  )
}

describe('Popover', () => {
  it('shows nothing while closed', () => {
    stubReducedMotion(true)

    render(<Harness initiallyOpen={false} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens a named panel on the page body', () => {
    stubReducedMotion(true)

    render(<Harness />)

    const panel = screen.getByRole('dialog', { name: 'Filter the list' })
    expect(panel.parentElement).toBe(document.body)
    expect(screen.getByRole('button', { name: 'Inside' })).toBeInTheDocument()
  })

  it('closes on a click outside', async () => {
    stubReducedMotion(true)
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)

    fireEvent.mouseDown(screen.getByText('Page text'))

    expect(onClose).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('stays open on a click inside the panel or on its button', () => {
    stubReducedMotion(true)
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Inside' }))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Filters' }))

    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes on Escape and gives the focus back to its button', () => {
    stubReducedMotion(true)
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    screen.getByRole('button', { name: 'Inside' }).focus()

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus()
  })

  it('leaves Escape to a list opened inside it', () => {
    stubReducedMotion(true)
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    const list = document.createElement('div')
    list.setAttribute('role', 'listbox')
    document.body.append(list)

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
    list.remove()
  })

  it('ignores an Escape that something else already used', () => {
    stubReducedMotion(true)
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    const used = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    used.preventDefault()

    act(() => {
      document.body.dispatchEvent(used)
    })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('moves the focus to its first control when it opens', () => {
    stubReducedMotion(true)
    render(<Harness initiallyOpen={false} />)

    fireEvent.click(screen.getByRole('button', { name: 'Filters' }))

    expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus()
  })

  it('goes round its controls with Tab and Shift+Tab, past the disabled ones', () => {
    stubReducedMotion(true)
    render(<Harness initiallyOpen={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }))

    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
  })

  it('moves between its controls with Down and Up, a row of choices counting as one', () => {
    stubReducedMotion(true)
    function Rows() {
      const anchor = useRef<HTMLButtonElement>(null)
      return (
        <>
          <button ref={anchor} type="button">Filters</button>
          <Popover open onClose={() => {}} anchor={anchor} label="Rows">
            <button type="button">First</button>
            <div role="group" aria-label="Status">
              <button type="button" aria-pressed={false}>Open</button>
              <button type="button" aria-pressed>Closed</button>
            </div>
            <input aria-label="Note" />
            <button type="button">Last</button>
          </Popover>
        </>
      )
    }
    render(<Rows />)
    const first = screen.getByRole('button', { name: 'First' })
    expect(first).toHaveFocus()

    fireEvent.keyDown(first, { key: 'ArrowUp' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: 'Closed' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    const note = screen.getByRole('textbox', { name: 'Note' })
    expect(note).toHaveFocus()
    // A text box keeps the arrows for its caret
    fireEvent.keyDown(note, { key: 'ArrowDown' })
    expect(note).toHaveFocus()

    screen.getByRole('button', { name: 'Last' }).focus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(note).toHaveFocus()

    screen.getByRole('button', { name: 'Open' }).focus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(first).toHaveFocus()
  })

  it('moves past a closed dropdown with Down', () => {
    stubReducedMotion(true)
    function WithSelect() {
      const anchor = useRef<HTMLButtonElement>(null)
      return (
        <>
          <button ref={anchor} type="button">Filters</button>
          <Popover open onClose={() => {}} anchor={anchor} label="Fields">
            <Select aria-label="Status" value="a" onChange={() => {}}>
              <option value="a">Active</option>
              <option value="b">Archived</option>
            </Select>
            <button type="button">Next</button>
          </Popover>
        </>
      )
    }
    render(<WithSelect />)
    const status = screen.getByRole('button', { name: 'Status' })
    status.focus()

    fireEvent.keyDown(status, { key: 'ArrowDown' })

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus()
  })

  it('leaves Down and Up to a control that uses them', () => {
    stubReducedMotion(true)
    function Picker() {
      const anchor = useRef<HTMLButtonElement>(null)
      return (
        <>
          <button ref={anchor} type="button">Filters</button>
          <Popover open onClose={() => {}} anchor={anchor} label="Picker">
            <button type="button" onKeyDown={(e) => e.key === 'ArrowDown' && e.preventDefault()}>Month</button>
            <button type="button">Next</button>
          </Popover>
        </>
      )
    }
    render(<Picker />)

    fireEvent.keyDown(screen.getByRole('button', { name: 'Month' }), { key: 'ArrowDown' })

    expect(screen.getByRole('button', { name: 'Month' })).toHaveFocus()
  })

  it('gives the focus back to its button when it closes with the focus inside', () => {
    stubReducedMotion(true)
    render(<Harness initiallyOpen={false} />)
    const button = screen.getByRole('button', { name: 'Filters' })
    fireEvent.click(button)
    expect(button).not.toHaveFocus()

    fireEvent.click(button)

    expect(button).toHaveFocus()
  })

  it('plays its exit before it goes', async () => {
    stubReducedMotion(false)
    render(<Harness />)

    fireEvent.mouseDown(screen.getByText('Page text'))

    expect(screen.getByRole('dialog')).toHaveAttribute('data-closing', 'true')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
