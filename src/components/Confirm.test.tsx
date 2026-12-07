import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfirmHost, ConfirmInline, confirmDialog, confirmThen, type ConfirmOptions } from './Confirm'

const remove: ConfirmOptions = { title: 'Delete this record?', message: 'It cannot be undone.', confirmLabel: 'Delete' }

beforeEach(() => {
  // Reduced motion: the dialog leaves at once
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
})

/** Opens a confirmation from outside React, as the app's handlers do. */
function ask(options: ConfirmOptions = remove): Promise<boolean> {
  let answer!: Promise<boolean>
  act(() => {
    answer = confirmDialog(options)
  })
  return answer
}

describe('confirmDialog', () => {
  it('answers no while no host is mounted', async () => {
    await expect(confirmDialog(remove)).resolves.toBe(false)
  })
})

describe('ConfirmHost', () => {
  it('shows nothing until a confirmation is asked', () => {
    render(<ConfirmHost />)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('asks the question and resolves to true on confirm', async () => {
    render(<ConfirmHost />)

    const answer = ask()
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this record?' })
    expect(dialog).toHaveAccessibleDescription('It cannot be undone.')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await expect(answer).resolves.toBe(true)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('resolves to false on Cancel', async () => {
    render(<ConfirmHost />)

    const answer = ask()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await expect(answer).resolves.toBe(false)
  })

  it('cancels on Escape without letting it reach the page', async () => {
    const pageKey = vi.fn()
    window.addEventListener('keydown', pageKey)
    render(<ConfirmHost />)

    const answer = ask()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

    await expect(answer).resolves.toBe(false)
    expect(pageKey).not.toHaveBeenCalled()
    window.removeEventListener('keydown', pageKey)
  })

  it('cancels on a click outside, not on one inside', async () => {
    render(<ConfirmHost />)

    const answer = ask()
    fireEvent.mouseDown(screen.getByText('It cannot be undone.'))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    fireEvent.mouseDown(screen.getByRole('alertdialog').parentElement!)
    await expect(answer).resolves.toBe(false)
  })

  it('starts on Cancel for a destructive action and on the confirm button otherwise', async () => {
    render(<ConfirmHost />)

    const first = ask()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await first
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    void ask({ title: 'Start the sync?', message: 'It takes a minute.', confirmLabel: 'Start', tone: 'default' })
    expect(await screen.findByRole('button', { name: 'Start' })).toHaveFocus()
  })

  it('keeps Tab between its buttons', () => {
    render(<ConfirmHost />)

    void ask()
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    const confirm = screen.getByRole('button', { name: 'Delete' })

    fireEvent.keyDown(cancel, { key: 'Tab' })
    expect(confirm).toHaveFocus()
    fireEvent.keyDown(confirm, { key: 'Tab' })
    expect(cancel).toHaveFocus()
    fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true })
    expect(confirm).toHaveFocus()
  })

  it('keeps other keys from the page shortcuts', () => {
    const pageKey = vi.fn()
    window.addEventListener('keydown', pageKey)
    render(<ConfirmHost />)

    void ask()
    fireEvent.keyDown(document.activeElement!, { key: 'k', metaKey: true })

    expect(pageKey).not.toHaveBeenCalled()
    window.removeEventListener('keydown', pageKey)
  })

  it('cancels the open confirmation when a newer one is asked', async () => {
    render(<ConfirmHost />)

    const older = ask()
    const newer = ask({ title: 'Stop the sync?', message: 'It will stop now.', confirmLabel: 'Stop sync' })

    await expect(older).resolves.toBe(false)
    expect(screen.getByRole('alertdialog', { name: 'Stop the sync?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop sync' }))
    await expect(newer).resolves.toBe(true)
  })

  it('gives the focus back to the element that opened it', async () => {
    render(
      <>
        <button type="button">Delete record</button>
        <ConfirmHost />
      </>,
    )
    const opener = screen.getByRole('button', { name: 'Delete record' })
    opener.focus()

    void ask()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(opener).toHaveFocus())
  })
})

describe('confirmThen', () => {
  it('runs the action only once the person confirms', async () => {
    render(<ConfirmHost />)
    const action = vi.fn()

    act(() => confirmThen(remove, action))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(action).not.toHaveBeenCalled()

    act(() => confirmThen(remove, action))
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(action).toHaveBeenCalledOnce())
  })
})

describe('ConfirmInline', () => {
  it('confirms once and locks', async () => {
    const confirm = vi.fn()
    render(<ConfirmInline title="Archive 3 orders?" message="They move to the archive." confirmLabel="Archive" onConfirm={confirm} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Archive' })))
    expect(confirm).toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Archive: confirmed')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('cancels', () => {
    const cancel = vi.fn()
    render(<ConfirmInline title="Delete?" message="This cannot be undone." confirmLabel="Delete" onConfirm={vi.fn()} onCancel={cancel} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(cancel).toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Canceled')
  })
})
