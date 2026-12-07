import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import SidePanel from './SidePanel'

/** A matchMedia where the reduced-motion query matches when `reduced` is true. */
const stubReducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: reduced, addEventListener: () => {}, removeEventListener: () => {} }))

type Props = Partial<Parameters<typeof SidePanel>[0]>

function renderPanel(props: Props = {}) {
  const onClose = vi.fn()
  const result = renderWithProviders(
    <>
      <input aria-label="Search the list" />
      <SidePanel mode="inline" label="Ada Lovelace details" header={<h2>Ada Lovelace</h2>} unit="person" onClose={onClose} {...props}>
        {props.children ?? (
          <>
            <p>Orders of the month</p>
            <button type="button">Accept</button>
          </>
        )}
      </SidePanel>
    </>,
  )
  return { ...result, onClose: props.onClose ?? onClose }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('SidePanel', () => {
  it('shows the details beside the list as a region', () => {
    stubReducedMotion(true)

    renderPanel({ actions: <button type="button">Send back</button>, footer: <span>8 orders</span> })

    const panel = screen.getByRole('region', { name: 'Ada Lovelace details' })
    expect(panel).toHaveTextContent('Ada Lovelace')
    expect(panel).toHaveTextContent('Orders of the month')
    expect(screen.getByRole('button', { name: 'Send back' })).toBeInTheDocument()
    expect(screen.getByText('8 orders')).toBeInTheDocument()
  })

  it('moves to the previous and next item, and turns an arrow off at the end of the list', () => {
    stubReducedMotion(true)
    const onNext = vi.fn()

    renderPanel({ onNext })

    expect(screen.getByRole('button', { name: 'Previous person' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Next person' }))
    expect(onNext).toHaveBeenCalledOnce()
  })

  it('links to the full page', () => {
    stubReducedMotion(true)

    renderPanel({ expandTo: '/people/1' })

    expect(screen.getByRole('link', { name: 'Open the full page' })).toHaveAttribute('href', '/people/1')
  })

  it('closes from its button at once under reduced motion', () => {
    stubReducedMotion(true)
    const { onClose } = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('plays its exit before it tells the parent to close, once', () => {
    stubReducedMotion(false)
    vi.useFakeTimers()
    const { onClose } = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(180)
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes on Escape', () => {
    stubReducedMotion(true)
    const { onClose } = renderPanel()

    fireEvent.keyDown(screen.getByRole('button', { name: 'Accept' }), { key: 'Escape' })

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('leaves Escape alone while the person types in a field of the page', () => {
    stubReducedMotion(true)
    const { onClose } = renderPanel()

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search the list' }), { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('leaves Escape to another dialog open over it', () => {
    stubReducedMotion(true)
    const { onClose } = renderPanel()
    const dialog = document.createElement('div')
    dialog.setAttribute('aria-modal', 'true')
    document.body.append(dialog)

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
    dialog.remove()
  })

  describe('as a sheet', () => {
    it('is a modal dialog that takes the focus and stops the page from scrolling', () => {
      stubReducedMotion(true)

      const { unmount } = renderPanel({ mode: 'sheet' })

      const sheet = screen.getByRole('dialog', { name: 'Ada Lovelace details' })
      expect(sheet).toHaveAttribute('aria-modal', 'true')
      expect(screen.getAllByRole('button', { name: 'Close details' }).find((b) => sheet.contains(b))).toHaveFocus()
      expect(document.body.style.overflow).toBe('hidden')

      unmount()
      expect(document.body.style.overflow).toBe('')
    })

    it('closes on Escape even from a field inside it', () => {
      stubReducedMotion(true)
      const { onClose } = renderPanel({ mode: 'sheet', children: <input aria-label="Note" /> })

      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Note' }), { key: 'Escape' })

      expect(onClose).toHaveBeenCalledOnce()
    })

    it('closes on a click on the backdrop', () => {
      stubReducedMotion(true)
      const { onClose } = renderPanel({ mode: 'sheet' })
      const sheet = screen.getByRole('dialog')

      const backdrop = screen.getAllByRole('button', { name: 'Close details' }).find((b) => !sheet.contains(b))!
      fireEvent.click(backdrop)

      expect(onClose).toHaveBeenCalledOnce()
    })

    it('keeps Tab inside', () => {
      stubReducedMotion(true)
      renderPanel({ mode: 'sheet', onPrev: () => {}, actions: <button type="button">Send back</button> })
      const sheet = screen.getByRole('dialog')
      const first = screen.getByRole('button', { name: 'Send back' })
      const last = screen.getByRole('button', { name: 'Accept' })
      expect(sheet).toContainElement(first)

      last.focus()
      fireEvent.keyDown(last, { key: 'Tab' })
      expect(first).toHaveFocus()

      fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
      expect(last).toHaveFocus()
    })
  })
})
