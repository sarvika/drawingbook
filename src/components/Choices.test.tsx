import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChipGroup, OptionGroup } from './Choices'

const items = [{ value: 'a', label: 'Top orders' }, { value: 'b', label: 'Revenue by region' }, { value: 'c', label: 'Open tasks' }]

describe('ChipGroup', () => {
  it('has one Tab stop and moves with the arrow keys', () => {
    const pick = vi.fn()
    render(<ChipGroup label="Suggestions" items={items} onPick={pick} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1])
    buttons[0]!.focus()
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' })
    expect(buttons[1]).toHaveFocus()
    fireEvent.keyDown(buttons[1]!, { key: 'End' })
    expect(buttons[2]).toHaveFocus()
    fireEvent.click(buttons[2]!)
    expect(pick).toHaveBeenCalledWith('c')
  })

  it('shows toggles as pressed', () => {
    render(<ChipGroup label="Filters" items={items} onPick={vi.fn()} selected={['b']} />)
    expect(screen.getByRole('button', { name: 'Revenue by region' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('OptionGroup', () => {
  const options = [{ value: 'keep', label: 'Keep both', description: 'Adds the new record' }, { value: 'merge', label: 'Merge' }]

  it('locks after submit and shows the answer', () => {
    const submit = vi.fn()
    render(<OptionGroup label="Duplicates" options={options} note="Reason" onSubmit={submit} />)
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: /Merge/ }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Reason' }), { target: { value: 'Same customer' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(submit).toHaveBeenCalledWith({ values: ['merge'], note: 'Same customer' })
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByText('Merge')).toBeInTheDocument()
  })

  it('allows several answers with multiple', () => {
    const change = vi.fn()
    render(<OptionGroup label="Include" options={options} multiple onChange={change} />)
    fireEvent.click(screen.getByRole('checkbox', { name: /Keep both/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Merge/ }))
    expect(change).toHaveBeenLastCalledWith(['keep', 'merge'])
  })
})
