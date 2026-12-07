import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MonthTabs from './MonthTabs'

beforeEach(() => {
  // November 2026 is the current month
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 18, 10))
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})

afterEach(() => {
  vi.useRealTimers()
})

const setup = (value: string) => {
  const onChange = vi.fn()
  render(<MonthTabs value={value} onChange={onChange} />)
  return onChange
}

describe('MonthTabs', () => {
  it('announces the month shown', () => {
    setup('2026-08')
    expect(screen.getByText('Showing August 2026')).toHaveAttribute('role', 'status')
    expect(screen.getByRole('button', { name: 'Choose month' })).toHaveTextContent('August2026')
  })

  it('steps to the previous and the next month', () => {
    const onChange = setup('2026-08')

    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-07')

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-09')
  })

  it('has no next month and no way back at the current month', () => {
    setup('2026-11')
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'This month' })).not.toBeInTheDocument()
  })

  it('goes back to the current month from another one', () => {
    const onChange = setup('2025-12')

    fireEvent.click(screen.getByRole('button', { name: 'This month' }))

    expect(onChange).toHaveBeenCalledWith('2026-11')
  })

  it('steps with the Left and Right keys, never into the future', () => {
    const onChange = setup('2026-11')
    const group = screen.getByRole('group', { name: 'Month' })

    fireEvent.keyDown(screen.getByRole('button', { name: 'Previous month' }), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('2026-10')

    onChange.mockClear()
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('steps forward with the Right key before the current month', () => {
    const onChange = setup('2026-01')

    fireEvent.keyDown(screen.getByRole('group', { name: 'Month' }), { key: 'ArrowRight' })

    expect(onChange).toHaveBeenCalledWith('2026-02')
  })

  it('picks a month from the month grid, where later months cannot be chosen', () => {
    const onChange = setup('2026-08')

    fireEvent.click(screen.getByRole('button', { name: 'Choose month' }))
    const panel = screen.getByRole('dialog', { name: 'Choose month' })
    expect(within(panel).getByRole('gridcell', { name: 'Dec' })).toBeDisabled()
    expect(within(panel).getByRole('gridcell', { name: 'Aug' })).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(within(panel).getByRole('gridcell', { name: 'Mar' }))

    expect(onChange).toHaveBeenCalledWith('2026-03')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('steps the month with [ and ] anywhere on the page, and not past the current month', () => {
    const onChange = setup('2026-10')
    fireEvent.keyDown(document.body, { key: '[' })
    expect(onChange).toHaveBeenLastCalledWith('2026-09')
    fireEvent.keyDown(document.body, { key: ']' })
    expect(onChange).toHaveBeenLastCalledWith('2026-11')
  })

  it('ignores ] at the current month and [ or ] while typing in a field', () => {
    const onChange = setup('2026-11')
    fireEvent.keyDown(document.body, { key: ']' })
    const input = document.createElement('input')
    document.body.appendChild(input)
    fireEvent.keyDown(input, { key: '[' })
    input.remove()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('goes to the current month with .', () => {
    const onChange = setup('2026-05')
    fireEvent.keyDown(document.body, { key: '.' })
    expect(onChange).toHaveBeenCalledWith('2026-11')
  })
})
