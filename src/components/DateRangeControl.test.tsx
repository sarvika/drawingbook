import { fireEvent, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DateRange } from '../lib/dateRange'
import { renderWithProviders } from '../test/render'
import DateRangeControl, { DateRangeField, useDateRange } from './DateRangeControl'

beforeEach(() => {
  // Today is Wednesday 18 November 2026; the year starts in April
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 18, 10))
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
})

/** The control with its state, and the range it stands for as text. */
function Harness({ initial, onChange }: { initial?: DateRange; onChange?: (preset: string, range: DateRange) => void }) {
  const range = useDateRange({ defaultPreset: 'lastMonth', startMonth: 4, initial, onChange })
  return (
    <>
      <DateRangeControl range={range} />
      <output>{`${range.preset} ${range.from} ${range.to}${range.isDefault ? ' default' : ''}`}</output>
    </>
  )
}

const shown = () => screen.getByRole('status')

const calendar = () => screen.getByRole('dialog', { name: 'Choose dates' })

/** Opens the range calendar from the dates button. */
const openCalendar = () => fireEvent.click(screen.getByRole('button', { name: /^Dates: / }))

/** Picks a day in the open range calendar. */
const pickDay = (day: string) => fireEvent.click(within(calendar()).getByRole('button', { name: day }))

/** Chooses which date the next click sets: Start or End. */
const chooseSide = (side: 'Start' | 'End') => fireEvent.click(within(calendar()).getByRole('button', { name: new RegExp(`^${side}`) }))

const side = (name: 'Start' | 'End') => within(calendar()).getByRole('button', { name: new RegExp(`^${name}`) })

/** Turns the calendar a month back or forward; the tests show one month, as on a phone. */
const turn = (label: 'Previous month' | 'Next month') => fireEvent.click(within(calendar()).getByRole('button', { name: label }))

const apply = () => fireEvent.click(within(calendar()).getByRole('button', { name: 'Apply' }))

const choosePreset = (label: string) => {
  openCalendar()
  fireEvent.click(within(calendar()).getByRole('button', { name: label }))
  apply()
}

describe('DateRangeControl in a dialog', () => {
  it('starts at the default preset', () => {
    renderWithProviders(<Harness />)

    expect(shown()).toHaveTextContent('lastMonth 2026-10-01 2026-10-31 default')
    expect(screen.getByRole('button', { name: 'Dates: Last month · 1–31 Oct 2026' })).toBeInTheDocument()
  })

  it('follows the company year for quarters', () => {
    renderWithProviders(<Harness />)

    choosePreset('This quarter')

    expect(shown()).toHaveTextContent('thisQuarter 2026-10-01 2026-11-18')
  })

  it('becomes Custom when days are picked', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    pickDay('Thursday 1 October 2026')
    pickDay('Monday 5 October 2026')
    apply()

    expect(shown()).toHaveTextContent('custom 2026-10-01 2026-10-05')
    expect(screen.getByRole('button', { name: 'Dates: 1–5 Oct 2026' })).toBeInTheDocument()
  })

  it('keeps the range when the calendar is canceled', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    pickDay('Tuesday 20 October 2026')
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Cancel' }))

    expect(shown()).toHaveTextContent('lastMonth 2026-10-01 2026-10-31 default')
  })

  it('starts from a range that matches a preset as that preset', () => {
    renderWithProviders(<Harness initial={['2026-11-01', '2026-11-18']} />)
    expect(shown()).toHaveTextContent('thisMonth 2026-11-01 2026-11-18')
  })

  it('starts from any other range as Custom', () => {
    renderWithProviders(<Harness initial={['2026-11-02', '2026-11-06']} />)
    expect(shown()).toHaveTextContent('custom 2026-11-02 2026-11-06')
  })
})

describe('DateRangeControl changes', () => {
  it('reports a preset and its dates', () => {
    const onChange = vi.fn()
    renderWithProviders(<Harness onChange={onChange} />)

    choosePreset('This year')

    expect(onChange).toHaveBeenLastCalledWith('thisYear', ['2026-04-01', '2026-11-18'])
    expect(shown()).toHaveTextContent('thisYear 2026-04-01 2026-11-18')
  })

  it('reports a custom range', () => {
    const onChange = vi.fn()
    renderWithProviders(<Harness onChange={onChange} />)

    openCalendar()
    chooseSide('End')
    pickDay('Tuesday 20 October 2026')
    apply()

    expect(onChange).toHaveBeenLastCalledWith('custom', ['2026-10-01', '2026-10-20'])
    expect(shown()).toHaveTextContent('custom 2026-10-01 2026-10-20')
  })
})

describe('RangeCalendar Start and End', () => {
  it('opens on Start, so a click moves the start of a set range and keeps the end', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    expect(side('Start')).toHaveAttribute('aria-pressed', 'true')
    expect(side('Start')).toHaveTextContent('Thu, 1 Oct 2026')
    expect(side('End')).toHaveTextContent('Sat, 31 Oct 2026')

    pickDay('Monday 12 October 2026')
    expect(side('End')).toHaveAttribute('aria-pressed', 'true')
    apply()

    expect(shown()).toHaveTextContent('custom 2026-10-12 2026-10-31')
  })

  it('moves on to End after the start, and the next click sets the end', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    pickDay('Monday 5 October 2026')
    pickDay('Friday 16 October 2026')
    apply()

    expect(shown()).toHaveTextContent('custom 2026-10-05 2026-10-16')
  })

  it('clears the end when the new start is after it', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    turn('Next month')
    pickDay('Monday 9 November 2026')

    expect(side('End')).toHaveTextContent('Choose a day')
    expect(within(calendar()).getByRole('button', { name: 'Apply' })).toBeDisabled()
    pickDay('Friday 13 November 2026')
    apply()

    expect(shown()).toHaveTextContent('custom 2026-11-09 2026-11-13')
  })

  it('sets the end when End is chosen', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    chooseSide('End')
    pickDay('Thursday 15 October 2026')
    apply()

    expect(shown()).toHaveTextContent('custom 2026-10-01 2026-10-15')
  })

  it('makes a day before the start on End the new start', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    chooseSide('End')
    turn('Previous month')
    pickDay('Monday 28 September 2026')

    expect(side('Start')).toHaveTextContent('Mon, 28 Sep 2026')
    expect(side('End')).toHaveTextContent('Choose a day')
    expect(side('End')).toHaveAttribute('aria-pressed', 'true')
  })

  it('goes back to Start after a preset', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    chooseSide('End')
    fireEvent.click(within(calendar()).getByRole('button', { name: 'This month' }))

    expect(side('Start')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('DateRangeField', () => {
  function Field({ startLocked }: { startLocked?: boolean }) {
    const [range, setRange] = useState<[string, string]>(['2026-10-01', ''])
    return (
      <>
        <DateRangeField from={range[0]} to={range[1]} endOptional startLocked={startLocked} aria-label="Dates" onChange={(f, t) => setRange([f, t])} />
        <output>{`${range[0]} ${range[1] || 'open'}`}</output>
      </>
    )
  }

  const openField = () => fireEvent.click(screen.getByRole('button', { name: /^Dates: / }))

  it('shows an open end as No end date', () => {
    renderWithProviders(<Field />)

    openField()

    expect(side('End')).toHaveTextContent('No end date')
  })

  it('opens an open range on End', () => {
    renderWithProviders(<Field />)

    openField()
    expect(side('End')).toHaveAttribute('aria-pressed', 'true')
    pickDay('Friday 16 October 2026')
    apply()

    expect(shown()).toHaveTextContent('2026-10-01 2026-10-16')
  })

  it('changes the start of an open range', () => {
    renderWithProviders(<Field />)

    openField()
    chooseSide('Start')
    pickDay('Wednesday 7 October 2026')
    apply()

    expect(shown()).toHaveTextContent('2026-10-07 open')
  })

  it('opens on End with Start disabled when the start is locked', () => {
    renderWithProviders(<Field startLocked />)

    openField()
    expect(side('Start')).toBeDisabled()
    expect(side('End')).toHaveAttribute('aria-pressed', 'true')
    turn('Previous month')
    expect(within(calendar()).getByRole('button', { name: 'Monday 28 September 2026' })).toHaveAttribute('aria-disabled', 'true')
    turn('Next month')

    pickDay('Friday 30 October 2026')
    apply()

    expect(shown()).toHaveTextContent('2026-10-01 2026-10-30')
  })
})

describe('RangeCalendar month jump', () => {
  it('jumps to a month of another year from the month name', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'October 2026' }))
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Previous year' }))
    fireEvent.click(within(calendar()).getByRole('gridcell', { name: 'Mar' }))

    expect(within(calendar()).getByRole('button', { name: 'March 2025' })).toBeInTheDocument()
    pickDay('Monday 3 March 2025')
    apply()

    expect(shown()).toHaveTextContent('custom 2025-03-03 2026-10-31')
  })

  it('goes back to the days with Escape and keeps the calendar open', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'October 2026' }))
    fireEvent.keyDown(within(calendar()).getByRole('gridcell', { name: 'Mar' }), { key: 'Escape' })

    expect(within(calendar()).getByRole('button', { name: 'October 2026' })).toBeInTheDocument()
    expect(within(calendar()).getByRole('button', { name: 'Thursday 1 October 2026' })).toHaveFocus()
  })

  it('cannot jump to a month outside the allowed dates', () => {
    renderWithProviders(<DateRangeField from="2026-10-05" to="2026-10-09" min="2026-09-01" max="2026-11-30" aria-label="Dates" onChange={() => {}} />)

    fireEvent.click(screen.getByRole('button', { name: /^Dates: / }))
    fireEvent.click(within(calendar()).getByRole('button', { name: 'October 2026' }))

    expect(within(calendar()).getByRole('gridcell', { name: 'Aug' })).toBeDisabled()
    expect(within(calendar()).getByRole('gridcell', { name: 'Dec' })).toBeDisabled()
    fireEvent.click(within(calendar()).getByRole('gridcell', { name: 'Sep' }))
    expect(within(calendar()).getByRole('button', { name: 'September 2026' })).toBeInTheDocument()
  })
})

describe('RangeCalendar on a wide screen', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce') || query.includes('min-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })

  /** The month names shown, left to right. */
  const monthNames = () => within(calendar()).getAllByTitle('Choose month and year').map((b) => b.textContent)

  it('shows the start month on the left and the end month on the right', () => {
    renderWithProviders(<Harness initial={['2026-06-08', '2026-09-18']} />)

    openCalendar()

    expect(monthNames()).toEqual(['June 2026', 'September 2026'])
  })

  it('shows the month after the start on the right when both days are in one month', () => {
    renderWithProviders(<Harness />)

    openCalendar()

    expect(monthNames()).toEqual(['October 2026', 'November 2026'])
    expect(within(calendar()).queryByRole('button', { name: 'Left: next month' })).not.toBeInTheDocument()
    expect(within(calendar()).queryByRole('button', { name: 'Right: previous month' })).not.toBeInTheDocument()
  })

  it('turns each side on its own', () => {
    renderWithProviders(<Harness initial={['2026-06-08', '2026-09-18']} />)

    openCalendar()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Left: next month' }))
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Right: previous month' }))

    expect(monthNames()).toEqual(['July 2026', 'August 2026'])
  })

  it('moves the left side back when the right one jumps before it', () => {
    renderWithProviders(<Harness initial={['2026-06-08', '2026-09-18']} />)

    openCalendar()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'September 2026' }))
    fireEvent.click(within(calendar()).getByRole('gridcell', { name: 'Mar' }))

    expect(monthNames()).toEqual(['February 2026', 'March 2026'])
  })

  it('shows the months of a chosen preset', () => {
    renderWithProviders(<Harness />)

    openCalendar()
    fireEvent.click(within(calendar()).getByRole('button', { name: 'This year' }))

    expect(monthNames()).toEqual(['April 2026', 'November 2026'])
  })
})
