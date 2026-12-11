import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DateInput, MonthPicker, dayCellClass, trailingBlanks } from './DatePicker'

beforeEach(() => {
  // Today is Wednesday 18 November 2026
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

/** A date field; `onChange` receives the picked value. */
const dateField = (props: { value?: string; min?: string; max?: string; disabled?: boolean } = {}) => {
  const onChange = vi.fn()
  render(
    <DateInput
      aria-label="Start"
      value={props.value ?? ''}
      min={props.min}
      max={props.max}
      disabled={props.disabled}
      onChange={(e) => onChange(e.target.value)}
    />,
  )
  return onChange
}

const open = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }))
const calendar = () => screen.getByRole('dialog', { name: 'Choose a date' })

describe('trailingBlanks', () => {
  it('fills the grid to six weeks', () => {
    expect(trailingBlanks(6, 30)).toBe(6)
    expect(trailingBlanks(6, 31)).toBe(5)
    expect(trailingBlanks(0, 28)).toBe(14)
  })
})

describe('dayCellClass', () => {
  it('marks the selected day and leaves days that cannot be picked muted', () => {
    expect(dayCellClass({ selectable: true, selected: true, weekend: false, cursor: false })).toContain('bg-accent')
    expect(dayCellClass({ selectable: false, selected: false, weekend: false, cursor: false })).toContain('cursor-default')
  })
})

describe('DateInput', () => {
  it('shows the date, or the placeholder without one', () => {
    dateField({ value: '2026-11-03' })
    expect(screen.getByRole('button', { name: 'Start' })).toHaveTextContent('Tue, 3 Nov 2026')
  })

  it('says what to do while empty', () => {
    dateField()
    expect(screen.getByRole('button', { name: 'Start' })).toHaveTextContent('Pick a date')
  })

  it('opens on the month of its date and picks a day', () => {
    const onChange = dateField({ value: '2026-09-10' })

    open()
    expect(within(calendar()).getByRole('grid', { name: 'September 2026' })).toBeInTheDocument()
    expect(within(calendar()).getByRole('gridcell', { name: 'Thursday 10 September 2026' })).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(within(calendar()).getByRole('gridcell', { name: 'Friday 25 September 2026' }))

    expect(onChange).toHaveBeenCalledWith('2026-09-25')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does not report the date it already has', () => {
    const onChange = dateField({ value: '2026-11-10' })
    open()

    fireEvent.click(within(calendar()).getByRole('gridcell', { name: 'Tuesday 10 November 2026' }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens on today without a date and picks today from the footer', () => {
    const onChange = dateField()

    open()
    expect(within(calendar()).getByRole('grid', { name: 'November 2026' })).toBeInTheDocument()
    expect(within(calendar()).queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Today' }))

    expect(onChange).toHaveBeenCalledWith('2026-11-18')
  })

  it('clears the date', () => {
    const onChange = dateField({ value: '2026-11-03' })
    open()

    fireEvent.click(within(calendar()).getByRole('button', { name: 'Clear' }))

    expect(onChange).toHaveBeenCalledWith('')
  })

  it('does not let days outside min and max be picked', () => {
    dateField({ value: '2026-11-10', min: '2026-11-05', max: '2026-11-20' })
    open()

    expect(within(calendar()).getByRole('gridcell', { name: 'Wednesday 4 November 2026' })).toBeDisabled()
    expect(within(calendar()).getByRole('gridcell', { name: 'Saturday 21 November 2026' })).toBeDisabled()
    expect(within(calendar()).getByRole('gridcell', { name: 'Thursday 5 November 2026' })).toBeEnabled()
    // No other month has days in the range
    expect(within(calendar()).getByRole('button', { name: 'Previous month' })).toBeDisabled()
    expect(within(calendar()).getByRole('button', { name: 'Next month' })).toBeDisabled()
  })

  it('has no Today button when today is out of range', () => {
    dateField({ max: '2026-10-31' })
    open()

    expect(within(calendar()).getByRole('grid', { name: 'October 2026' })).toBeInTheDocument()
    expect(within(calendar()).queryByRole('button', { name: 'Today' })).not.toBeInTheDocument()
  })

  it('moves with the arrow keys and picks with Enter', () => {
    const onChange = dateField({ value: '2026-11-10' })
    open()
    const grid = within(calendar()).getByRole('grid')

    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    fireEvent.keyDown(grid, { key: 'ArrowDown' })
    fireEvent.keyDown(grid, { key: 'Enter' })

    expect(onChange).toHaveBeenCalledWith('2026-11-18')
  })

  it('moves by month with Page Up and Page Down', () => {
    dateField({ value: '2026-11-10' })
    open()

    fireEvent.keyDown(within(calendar()).getByRole('grid'), { key: 'PageUp' })
    expect(within(calendar()).getByRole('grid', { name: 'October 2026' })).toBeInTheDocument()

    fireEvent.click(within(calendar()).getByRole('button', { name: 'Next month' }))
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Next month' }))
    expect(within(calendar()).getByRole('grid', { name: 'December 2026' })).toBeInTheDocument()
  })

  it('switches to the months of a year from the title', () => {
    dateField({ value: '2026-11-30' })
    open()

    fireEvent.click(within(calendar()).getByRole('button', { name: 'November 2026' }))
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Previous year' }))
    fireEvent.click(within(calendar()).getByRole('gridcell', { name: 'Feb' }))

    // The 30th does not exist in February, so the cursor goes to its last day
    expect(within(calendar()).getByRole('grid', { name: 'February 2025' })).toBeInTheDocument()
  })

  it('closes on Escape, the months view first', () => {
    dateField({ value: '2026-11-10' })
    open()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'November 2026' }))

    fireEvent.keyDown(calendar(), { key: 'Escape' })
    expect(within(calendar()).getByRole('grid', { name: 'November 2026' })).toBeInTheDocument()

    fireEvent.keyDown(calendar(), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes on a click outside', () => {
    dateField({ value: '2026-11-10' })
    open()

    fireEvent.mouseDown(document.body)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens from the keyboard with the Down key', () => {
    dateField({ value: '2026-11-10' })

    fireEvent.keyDown(screen.getByRole('button', { name: 'Start' }), { key: 'ArrowDown' })

    expect(calendar()).toBeInTheDocument()
  })

  it('does not open while disabled', () => {
    dateField({ disabled: true })

    open()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('MonthPicker', () => {
  const setup = (value: string, max?: string) => {
    const onChange = vi.fn()
    render(
      <MonthPicker value={value} max={max} onChange={onChange}>
        Month
      </MonthPicker>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Choose month' }))
    return { onChange, panel: screen.getByRole('dialog', { name: 'Choose month' }) }
  }

  it('picks a month of another year', () => {
    const { onChange, panel } = setup('2026-05')

    fireEvent.click(within(panel).getByRole('button', { name: 'Next year' }))
    fireEvent.click(within(panel).getByRole('gridcell', { name: 'Jan' }))

    expect(onChange).toHaveBeenCalledWith('2027-01')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does not go past the latest month', () => {
    const { panel } = setup('2026-05', '2026-11')

    expect(within(panel).getByRole('button', { name: 'Next year' })).toBeDisabled()
    expect(within(panel).getByRole('gridcell', { name: 'Dec' })).toBeDisabled()
  })

  it('jumps to the current month from the footer', () => {
    const { onChange, panel } = setup('2025-03', '2026-11')

    fireEvent.click(within(panel).getByRole('button', { name: 'This month' }))

    expect(onChange).toHaveBeenCalledWith('2026-11')
  })

  it('moves with the arrow keys and picks with Enter', () => {
    const { onChange, panel } = setup('2026-05')
    const grid = within(panel).getByRole('grid', { name: '2026' })

    fireEvent.keyDown(grid, { key: 'ArrowDown' })
    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    fireEvent.keyDown(grid, { key: 'Enter' })

    expect(onChange).toHaveBeenCalledWith('2026-09')
  })

  it('closes on Escape without a change', () => {
    const { onChange, panel } = setup('2026-05')

    fireEvent.keyDown(panel, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('MonthPicker variant', () => {
  it('draws the button as a field with variant="field"', () => {
    render(<MonthPicker value="2026-11" onChange={() => {}} variant="field">November 2026</MonthPicker>)
    const button = screen.getByRole('button', { name: 'Choose month' })
    expect(button.className).toContain('ring-field')
    expect(button.className).toContain('h-9')
  })
})

