import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SummaryBar, { type SummaryItem } from './SummaryBar'

const item = (overrides: Partial<SummaryItem>): SummaryItem => ({
  key: 'all',
  label: 'Everyone',
  value: 12,
  note: 'In your team',
  active: false,
  onClick: () => {},
  ...overrides,
})

describe('SummaryBar', () => {
  it('shows each number with its label, unit and note', () => {
    render(
      <SummaryBar
        label="Team summary"
        items={[item({ key: 'all', unit: 'people' }), item({ key: 'missing', label: 'Missing days', value: 3, note: 'Need a reminder', tone: 'warn' })]}
      />,
    )

    const bar = screen.getByRole('region', { name: 'Team summary' })
    const buttons = screen.getAllByRole('button')
    expect(bar).toContainElement(buttons[0]!)
    expect(buttons[0]).toHaveTextContent('Everyone12peopleIn your team')
    expect(buttons[1]).toHaveTextContent('Missing days3Need a reminder')
  })

  it('marks the chosen number', () => {
    render(<SummaryBar items={[item({ key: 'all', active: true }), item({ key: 'late', label: 'Late', active: false })]} />)

    expect(screen.getByRole('button', { name: /Everyone/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Late/ })).toHaveAttribute('aria-pressed', 'false')
  })

  it('filters by the number that is pressed', () => {
    const onLate = vi.fn()
    render(<SummaryBar items={[item({ key: 'all' }), item({ key: 'late', label: 'Late', onClick: onLate })]} />)

    fireEvent.click(screen.getByRole('button', { name: /Late/ }))

    expect(onLate).toHaveBeenCalledOnce()
  })

  it('is named Summary by default', () => {
    render(<SummaryBar items={[item({})]} />)
    expect(screen.getByRole('region', { name: 'Summary' })).toBeInTheDocument()
  })
})
