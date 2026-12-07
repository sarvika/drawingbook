import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Rows3 } from 'lucide-react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CheckBox, PanelButton, Switch } from './parts'

// The panel's open and close animations read the reduced-motion setting; with it on, the panel goes at once
beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})

describe('PanelButton', () => {
  it('opens its panel under the button and closes it again', async () => {
    render(
      <PanelButton label="Density" icon={Rows3}>
        {() => <p>Row height</p>}
      </PanelButton>,
    )
    const button = screen.getByRole('button', { name: 'Density' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('dialog', { name: 'Density' })).toHaveTextContent('Row height')

    fireEvent.click(button)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('gives the panel a way to close itself', async () => {
    render(
      <PanelButton label="Columns" icon={Rows3}>
        {(close) => (
          <button type="button" onClick={close}>
            Done
          </button>
        )}
      </PanelButton>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }))

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Columns' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the badge only while something is on', () => {
    const { rerender } = render(
      <PanelButton label="Columns" icon={Rows3} badge={2}>
        {() => null}
      </PanelButton>,
    )
    expect(screen.getByRole('button', { name: /Columns/ })).toHaveTextContent(/^Columns2$/)

    rerender(
      <PanelButton label="Columns" icon={Rows3} badge={0}>
        {() => null}
      </PanelButton>,
    )
    expect(screen.getByRole('button', { name: /Columns/ })).toHaveTextContent(/^Columns$/)
  })
})

describe('CheckBox', () => {
  it('reports the opposite of its state, with the Shift key', () => {
    const onChange = vi.fn()
    render(<CheckBox checked={false} onChange={onChange} label="Select row 1" />)
    const box = screen.getByRole('checkbox', { name: 'Select row 1' })
    expect(box).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(box, { shiftKey: true })

    expect(onChange).toHaveBeenCalledWith(true, { shiftKey: true })
  })

  it('unticks a ticked box', () => {
    const onChange = vi.fn()
    render(<CheckBox checked onChange={onChange} label="Select row 1" />)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }))

    expect(onChange).toHaveBeenCalledWith(false, { shiftKey: false })
  })

  it('is mixed while half-ticked', () => {
    render(<CheckBox checked={false} indeterminate onChange={() => {}} label="Select every row" />)
    expect(screen.getByRole('checkbox', { name: 'Select every row' })).toHaveAttribute('aria-checked', 'mixed')
  })

  it('does not pass the click on to the row around it', () => {
    const onRow = vi.fn()
    render(
      <div onClick={onRow}>
        <CheckBox checked={false} onChange={() => {}} label="Select row 1" />
      </div>,
    )

    fireEvent.click(screen.getByRole('checkbox'))

    expect(onRow).not.toHaveBeenCalled()
  })
})

describe('Switch', () => {
  it('turns on and off', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Switch on={false} onChange={onChange} label="Show Unit" />)
    const toggle = screen.getByRole('switch', { name: 'Show Unit' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(toggle)
    expect(onChange).toHaveBeenLastCalledWith(true)

    rerender(<Switch on onChange={onChange} label="Show Unit" />)
    fireEvent.click(toggle)
    expect(onChange).toHaveBeenLastCalledWith(false)
  })

  it('does nothing while disabled', () => {
    const onChange = vi.fn()
    render(<Switch on={false} onChange={onChange} label="Show Unit" disabled />)

    fireEvent.click(screen.getByRole('switch', { name: 'Show Unit' }))

    expect(onChange).not.toHaveBeenCalled()
  })
})
