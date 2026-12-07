import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SubmitField, type SubmitFieldProps } from './SubmitField'

function Field(props: Partial<SubmitFieldProps> & { onSubmit: (v: string) => void }) {
  const [value, setValue] = useState('')
  return <SubmitField label="Comment" value={value} onChange={setValue} {...props} />
}

describe('SubmitField', () => {
  it('sends on Enter and not on Shift+Enter', () => {
    const submit = vi.fn()
    render(<Field onSubmit={submit} />)
    const box = screen.getByRole('textbox', { name: 'Comment' })
    fireEvent.change(box, { target: { value: 'Looks good' } })
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })
    expect(submit).not.toHaveBeenCalled()
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(submit).toHaveBeenCalledWith('Looks good')
  })

  it('does not send empty text or while busy', () => {
    const submit = vi.fn()
    const { rerender } = render(<Field onSubmit={submit} />)
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    rerender(<Field onSubmit={submit} busy />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hi' } })
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(submit).not.toHaveBeenCalled()
  })

  it('shows Stop while busy', () => {
    const stop = vi.fn()
    render(<Field onSubmit={vi.fn()} busy onStop={stop} />)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(stop).toHaveBeenCalled()
  })

  it('sends on Ctrl+Enter with mod-enter', () => {
    const submit = vi.fn()
    render(<Field onSubmit={submit} submitOn="mod-enter" />)
    const box = screen.getByRole('textbox')
    fireEvent.change(box, { target: { value: 'Note' } })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(submit).not.toHaveBeenCalled()
    fireEvent.keyDown(box, { key: 'Enter', ctrlKey: true })
    expect(submit).toHaveBeenCalledWith('Note')
  })
})
