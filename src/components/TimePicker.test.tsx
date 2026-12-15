import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DateTimeRangeField } from './DateRangeControl'
import { HourCycleProvider } from './TimeParts'
import { DateTimeInput, TimeInput, TimeRangeField, TimeSegmentInput } from './TimePicker'

beforeEach(() => {
  // Now is Wednesday 18 November 2026, 10:00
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
})

afterEach(() => {
  vi.useRealTimers()
})

/** Renders a control that keeps its value; `onChange` gets each new value. */
function withState<V>(initial: V, draw: (value: V, set: (v: V) => void) => React.ReactNode) {
  const onChange = vi.fn()
  function Host() {
    const [value, setValue] = useState(initial)
    return <>{draw(value, (v) => { setValue(v); onChange(v) })}</>
  }
  render(<Host />)
  return onChange
}

const type = (el: HTMLElement, keys: string) => [...keys].forEach((key) => fireEvent.keyDown(el, { key }))
const group = (name: string) => screen.getByRole('group', { name })
const cell = (grid: string, name: string) => within(group(grid)).getByRole('button', { name })

describe('TimeInput', () => {
  const field = (props: { value?: string; min?: string; max?: string; seconds?: boolean; hourCycle?: 12 | 24; step?: number } = {}) =>
    withState(props.value ?? '', (value, set) => <TimeInput aria-label="Starts" {...props} value={value} onChange={(e) => set(e.target.value)} />)
  const open = () => fireEvent.click(screen.getByRole('button', { name: 'Starts' }))

  it('shows the time in either hour cycle, or the placeholder', () => {
    render(
      <>
        <TimeInput aria-label="A" value="14:30" onChange={() => undefined} />
        <TimeInput aria-label="B" value="14:30" onChange={() => undefined} hourCycle={12} />
        <TimeInput aria-label="C" value="" onChange={() => undefined} />
      </>,
    )
    expect(screen.getByRole('button', { name: 'A' })).toHaveTextContent('14:30')
    expect(screen.getByRole('button', { name: 'B' })).toHaveTextContent('2:30 PM')
    expect(screen.getByRole('button', { name: 'C' })).toHaveTextContent('Pick a time')
  })

  it('opens with every hour and the minute marks in view, and the focus on the hour part', () => {
    field({ value: '09:30' })
    open()
    expect(within(group('Hour')).getAllByRole('button')).toHaveLength(24)
    expect(within(group('Minute')).getAllByRole('button')).toHaveLength(12)
    expect(cell('Hour', '09')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('spinbutton', { name: 'Hours' })).toHaveFocus()
  })

  it('picks an hour and stays open, then a minute and closes', () => {
    const onChange = field({ value: '09:30' })
    open()
    fireEvent.click(cell('Hour', '14'))
    expect(onChange).toHaveBeenLastCalledWith('14:30')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(cell('Minute', ':45'))
    expect(onChange).toHaveBeenLastCalledWith('14:45')
    expect(screen.getByRole('button', { name: 'Starts' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('takes any minute typed in the parts', () => {
    const onChange = field({ value: '09:30' })
    open()
    const hours = screen.getByRole('spinbutton', { name: 'Hours' })
    type(hours, '16')
    type(screen.getByRole('spinbutton', { name: 'Minutes' }), '37')
    expect(onChange).toHaveBeenLastCalledWith('16:37')
    fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Minutes' }), { key: 'Enter' })
    expect(screen.getByRole('button', { name: 'Starts' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('has seconds when asked', () => {
    const onChange = field({ value: '09:30:00', seconds: true })
    open()
    fireEvent.click(cell('Second', ':15'))
    expect(onChange).toHaveBeenLastCalledWith('09:30:15')
    open()
    type(screen.getByRole('spinbutton', { name: 'Seconds' }), '42')
    expect(onChange).toHaveBeenLastCalledWith('09:30:42')
  })

  it('shows 12-hour hours with AM and PM', () => {
    const onChange = field({ value: '09:30', hourCycle: 12 })
    open()
    expect(within(group('Hour')).getAllByRole('button')).toHaveLength(12)
    fireEvent.click(within(group('AM or PM')).getByRole('button', { name: 'PM' }))
    expect(onChange).toHaveBeenLastCalledWith('21:30')
  })

  it('disables hours and minutes outside min and max', () => {
    field({ value: '09:30', min: '09:15', max: '17:00' })
    open()
    expect(cell('Hour', '08')).toBeDisabled()
    expect(cell('Hour', '17')).toBeEnabled()
    expect(cell('Hour', '18')).toBeDisabled()
    expect(cell('Minute', ':10')).toBeDisabled()
    expect(cell('Minute', ':15')).toBeEnabled()
  })

  it('moves a pick into min and max', () => {
    const onChange = field({ value: '09:05', min: '08:30', max: '17:00' })
    open()
    fireEvent.click(cell('Hour', '08'))
    expect(onChange).toHaveBeenLastCalledWith('08:30')
  })

  it('moves through a grid with the arrow keys', () => {
    field({ value: '09:30' })
    open()
    cell('Hour', '09').focus()
    fireEvent.keyDown(cell('Hour', '09'), { key: 'ArrowDown' })
    expect(cell('Hour', '15')).toHaveFocus()
    fireEvent.keyDown(cell('Hour', '15'), { key: 'ArrowRight' })
    expect(cell('Hour', '16')).toHaveFocus()
  })

  it('clears the time and picks now', () => {
    const onChange = field({ value: '09:00' })
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith('')
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Now' }))
    expect(onChange).toHaveBeenLastCalledWith('10:00')
  })
})

describe('TimeSegmentInput', () => {
  const field = (props: { value?: string; hourCycle?: 12 | 24; min?: string; max?: string; step?: number; seconds?: boolean } = {}) =>
    withState(props.value ?? '', (value, set) => <TimeSegmentInput aria-label="Opens" {...props} value={value} onChange={(e) => set(e.target.value)} />)
  const hours = () => screen.getByRole('spinbutton', { name: 'Hours' })
  const minutes = () => screen.getByRole('spinbutton', { name: 'Minutes' })

  it('takes typed digits and moves on to the minutes', () => {
    const onChange = field()
    hours().focus()
    type(hours(), '14')
    expect(minutes()).toHaveFocus()
    type(minutes(), '35')
    expect(onChange).toHaveBeenLastCalledWith('14:35')
  })

  it('moves on after one digit that cannot start a two-digit hour', () => {
    const onChange = field()
    hours().focus()
    type(hours(), '7')
    expect(minutes()).toHaveFocus()
    type(minutes(), '05')
    expect(onChange).toHaveBeenLastCalledWith('07:05')
  })

  it('steps parts with the arrow keys, wrapping round', () => {
    const onChange = field({ value: '23:50', step: 15 })
    fireEvent.keyDown(hours(), { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith('00:50')
    fireEvent.keyDown(minutes(), { key: 'ArrowDown' })
    expect(onChange).toHaveBeenLastCalledWith('00:45')
  })

  it('reports no time while a part is empty', () => {
    const onChange = field({ value: '09:30' })
    fireEvent.keyDown(minutes(), { key: 'Backspace' })
    expect(onChange).toHaveBeenLastCalledWith('')
  })

  it('has a seconds part', () => {
    const onChange = field({ value: '09:30:00', seconds: true })
    type(screen.getByRole('spinbutton', { name: 'Seconds' }), '09')
    expect(onChange).toHaveBeenLastCalledWith('09:30:09')
  })

  it('shows 12-hour time with AM and PM', () => {
    const onChange = field({ value: '09:30', hourCycle: 12 })
    fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'AM or PM' }), { key: 'p' })
    expect(onChange).toHaveBeenLastCalledWith('21:30')
    expect(hours()).toHaveTextContent('09')
  })

  it('marks a time outside min and max invalid', () => {
    field({ value: '18:00', min: '09:00', max: '17:00' })
    expect(group('Opens')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('TimeRangeField', () => {
  const field = (props: { from?: string; to?: string; hourCycle?: 12 | 24; step?: 15 | 30 | 60; min?: string; max?: string } = {}) =>
    withState({ from: props.from ?? '', to: props.to ?? '' }, (r, set) => (
      <TimeRangeField aria-label="Shift" {...props} from={r.from} to={r.to} onChange={(from, to) => set({ from, to })} />
    ))
  const open = () => fireEvent.click(screen.getByRole('button', { name: 'Shift' }))
  const block = (name: string) => within(screen.getByRole('grid', { name: 'Day' })).getByRole('gridcell', { name })
  const apply = () => fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

  it('shows the range and its length', () => {
    field({ from: '09:00', to: '17:30' })
    expect(screen.getByRole('button', { name: 'Shift' })).toHaveTextContent('09:00 – 17:308 h 30 min')
  })

  it('shows the whole day as blocks, with no scrolling list', () => {
    field()
    open()
    expect(within(screen.getByRole('grid', { name: 'Day' })).getAllByRole('gridcell')).toHaveLength(96)
  })

  it('picks a start block and an end block, shading the time between', () => {
    const onChange = field()
    open()
    fireEvent.click(block('09:00 to 09:15'))
    fireEvent.click(block('17:15 to 17:30'))
    expect(block('12:00 to 12:15')).toHaveAttribute('aria-selected', 'true')
    expect(block('08:45 to 09:00')).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByText('09:00 – 17:30')).toBeInTheDocument()
    apply()
    expect(onChange).toHaveBeenLastCalledWith({ from: '09:00', to: '17:30' })
  })

  it('takes exact times typed in Start and End', () => {
    const onChange = field({ from: '09:00', to: '10:00' })
    open()
    const end = within(group('End time'))
    type(end.getByRole('spinbutton', { name: 'Hours' }), '10')
    type(end.getByRole('spinbutton', { name: 'Minutes' }), '07')
    apply()
    expect(onChange).toHaveBeenLastCalledWith({ from: '09:00', to: '10:07' })
  })

  it('cannot apply an end that is not after the start', () => {
    field({ from: '09:00', to: '10:00' })
    open()
    type(within(group('End time')).getByRole('spinbutton', { name: 'Hours' }), '08')
    expect(screen.getByText('The end is not after the start')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })

  it('ends at the end of the day as 24:00', () => {
    const onChange = field({ step: 60 })
    open()
    fireEvent.click(block('22:00 to 23:00'))
    fireEvent.click(block('23:00 to 24:00'))
    apply()
    expect(onChange).toHaveBeenLastCalledWith({ from: '22:00', to: '24:00' })
  })

  it('labels the hours in 12-hour time', () => {
    field({ from: '09:00', to: '13:30', hourCycle: 12 })
    expect(screen.getByRole('button', { name: 'Shift' })).toHaveTextContent('9:00 AM – 1:30 PM')
  })
})

describe('DateTimeInput', () => {
  const field = (props: { value?: string; min?: string; seconds?: boolean } = {}) =>
    withState(props.value ?? '', (value, set) => <DateTimeInput aria-label="Due" {...props} value={value} onChange={(e) => set(e.target.value)} />)
  const open = () => fireEvent.click(screen.getByRole('button', { name: 'Due' }))
  const panel = () => screen.getByRole('dialog', { name: 'Choose a date and time' })

  it('shows the date and time', () => {
    field({ value: '2026-11-20T14:30' })
    expect(screen.getByRole('button', { name: 'Due' })).toHaveTextContent('Fri, 20 Nov 2026, 14:30')
  })

  it('keeps the time when the day changes and stays open', () => {
    const onChange = field({ value: '2026-11-20T14:30' })
    open()
    fireEvent.click(within(panel()).getByRole('gridcell', { name: 'Wednesday 25 November 2026' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-11-25T14:30')
    expect(panel()).toBeInTheDocument()
  })

  it('picks a time on today when no day is picked', () => {
    const onChange = field()
    open()
    fireEvent.click(cell('Hour', '15'))
    fireEvent.click(cell('Minute', ':20'))
    expect(onChange).toHaveBeenLastCalledWith('2026-11-18T15:20')
    expect(screen.getByRole('button', { name: 'Due' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('limits the times on the first allowed day', () => {
    field({ min: '2026-11-18T12:00' })
    open()
    expect(cell('Hour', '11')).toBeDisabled()
    expect(cell('Hour', '12')).toBeEnabled()
  })
})

describe('DateTimeRangeField', () => {
  const field = (props: { from?: string; to?: string; hourCycle?: 12 | 24 } = {}) =>
    withState({ from: props.from ?? '', to: props.to ?? '' }, (r, set) => (
      <DateTimeRangeField aria-label="Window" {...props} from={r.from} to={r.to} onChange={(from, to) => set({ from, to })} />
    ))
  const open = () => fireEvent.click(screen.getByRole('button', { name: /^Window/ }))
  const day = (name: string) => screen.getByRole('button', { name })

  it('shows the start and end with the length between', () => {
    field({ from: '2027-01-01T03:00', to: '2027-01-04T12:00', hourCycle: 12 })
    expect(screen.getByRole('button', { name: /^Window/ })).toHaveTextContent('Fri 1 Jan, 3:00 AM – Mon 4 Jan, 12:00 PM3 d 9 h')
  })

  it('picks days on the calendar and times on the grids', () => {
    const onChange = field({ from: '2026-11-02T09:00', to: '2026-11-03T17:00' })
    open()
    const start = within(group('Start time grids'))
    const end = within(group('End time grids'))
    fireEvent.click(day('Monday 2 November 2026'))
    fireEvent.click(within(start.getByRole('group', { name: 'Hour' })).getByRole('button', { name: '03' }))
    fireEvent.click(day('Thursday 5 November 2026'))
    fireEvent.click(within(end.getByRole('group', { name: 'Hour' })).getByRole('button', { name: '12' }))
    fireEvent.click(within(end.getByRole('group', { name: 'Minute' })).getByRole('button', { name: ':00' }))
    expect(screen.getByText('Mon 2 Nov, 03:00 – Thu 5 Nov, 12:00')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenLastCalledWith({ from: '2026-11-02T03:00', to: '2026-11-05T12:00' })
  })

  it('cannot apply an end before the start on the same day', () => {
    field({ from: '2026-11-02T09:00', to: '2026-11-02T17:00' })
    open()
    fireEvent.click(screen.getByRole('button', { name: /^End/ }))
    type(within(group('End time')).getByRole('spinbutton', { name: 'Hours' }), '08')
    expect(screen.getByText('The end is not after the start')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })
})

describe('HourCycleProvider', () => {
  it('sets 12-hour time for the controls inside it, and a control can set its own', () => {
    render(
      <HourCycleProvider hourCycle={12}>
        <TimeInput aria-label="App" value="14:30" onChange={() => undefined} />
        <TimeInput aria-label="Own" value="14:30" onChange={() => undefined} hourCycle={24} />
        <TimeRangeField aria-label="Range" from="09:00" to="13:30" onChange={() => undefined} />
        <DateTimeInput aria-label="Moment" value="2026-11-20T17:00" onChange={() => undefined} />
      </HourCycleProvider>,
    )
    expect(screen.getByRole('button', { name: 'App' })).toHaveTextContent('2:30 PM')
    expect(screen.getByRole('button', { name: 'Own' })).toHaveTextContent('14:30')
    expect(screen.getByRole('button', { name: 'Range' })).toHaveTextContent('9:00 AM – 1:30 PM')
    expect(screen.getByRole('button', { name: 'Moment' })).toHaveTextContent('Fri, 20 Nov 2026, 5:00 PM')
  })
})
