import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Editor } from '@tiptap/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RichEditor, RichView, isBlank, toBody } from './RichText'

beforeEach(() => {
  // ProseMirror measures the selection to scroll it into view; jsdom has no layout
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = () => new DOMRect()
  document.elementFromPoint = () => null
})

const doc = (...content: object[]) => JSON.stringify({ type: 'doc', content })
const paragraph = (text: string, marks?: object[]) => ({ type: 'paragraph', content: [{ type: 'text', text, ...(marks && { marks }) }] })

/** Renders the editor and gives back the editor it hands over. */
async function editorWith(body?: string | null) {
  const onReady = vi.fn<(e: Editor) => void>()
  render(<RichEditor body={body} onReady={onReady} />)
  await waitFor(() => expect(onReady).toHaveBeenCalled())
  return onReady.mock.calls.at(-1)![0]
}

describe('RichView', () => {
  it('shows a stored note with its formatting', () => {
    render(<RichView body={doc(paragraph('Approved by ', []), paragraph('the client', [{ type: 'bold' }]))} />)
    expect(screen.getByText('Approved by')).toBeInTheDocument()
    expect(screen.getByText('the client').tagName).toBe('STRONG')
  })

  it('shows nothing for a body that is not JSON', () => {
    const { container } = render(<RichView body="not json" />)
    expect(container).toHaveTextContent('')
  })

  it('follows a changed body', async () => {
    const { rerender } = render(<RichView body={doc(paragraph('First'))} />)
    rerender(<RichView body={doc(paragraph('Second'))} />)
    expect(await screen.findByText('Second')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })

  it('is read only', () => {
    render(<RichView body={doc(paragraph('Fixed'))} />)
    expect(screen.getByText('Fixed').closest('[contenteditable]')).toHaveAttribute('contenteditable', 'false')
  })
})

describe('RichEditor', () => {
  it('hands the editor to the parent, with the stored note in it', async () => {
    const editor = await editorWith(doc(paragraph('Scope change')))
    expect(editor.getText()).toBe('Scope change')
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveTextContent('Scope change')
  })

  it('starts empty without a body', async () => {
    const editor = await editorWith(null)
    expect(isBlank(editor)).toBe(true)
  })

  it('offers only the formatting a note can hold', () => {
    render(<RichEditor onReady={() => {}} />)
    const toolbar = screen.getByRole('toolbar', { name: 'Text formatting' })
    expect(Array.from(toolbar.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Bold',
      'Italic',
      'Bulleted list',
      'Numbered list',
      'Link',
    ])
  })

  it('makes the selected text bold', async () => {
    const editor = await editorWith(doc(paragraph('Rush')))
    act(() => {
      editor.commands.selectAll()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
    await waitFor(() => expect(toBody(editor)).toContain('"bold"'))
    expect(screen.getByText('Rush').tagName).toBe('STRONG')
  })

  it('turns the text into a bulleted list', async () => {
    const editor = await editorWith(doc(paragraph('One')))
    fireEvent.click(screen.getByRole('button', { name: 'Bulleted list' }))
    await waitFor(() => expect(editor.getJSON().content?.[0]?.type).toBe('bulletList'))
  })

  it('refuses a link address without http or https', async () => {
    await editorWith(doc(paragraph('Ticket')))
    fireEvent.click(screen.getByRole('button', { name: 'Link' }))
    const input = screen.getByRole('textbox', { name: 'Link address' })
    fireEvent.change(input, { target: { value: 'example.com' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByRole('alert')).toHaveTextContent('Use an address that starts with http:// or https://')
    expect(input).toHaveAttribute('aria-invalid', 'true')

    // Typing again clears the problem
    fireEvent.change(input, { target: { value: 'https://example.com' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('links the selected text', async () => {
    const editor = await editorWith(doc(paragraph('Ticket')))
    act(() => {
      editor.commands.selectAll()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Link' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Link address' }), { target: { value: 'https://tracker.example.com/T-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(screen.queryByRole('textbox', { name: 'Link address' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('link', { name: 'Ticket' })).toHaveAttribute('href', 'https://tracker.example.com/T-1'))
  })

  it('closes the link box with Escape or Cancel', async () => {
    await editorWith()
    fireEvent.click(screen.getByRole('button', { name: 'Link' }))
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Link address' }), { key: 'Escape' })
    expect(screen.queryByRole('textbox', { name: 'Link address' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Link' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('textbox', { name: 'Link address' })).not.toBeInTheDocument()
  })
})

describe('toBody', () => {
  it('is the editor content as JSON text', async () => {
    const body = doc(paragraph('Saved'))
    const editor = await editorWith(body)
    expect(JSON.parse(toBody(editor))).toEqual(JSON.parse(body))
  })
})
