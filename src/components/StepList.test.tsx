import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepList } from './StepList'

describe('StepList', () => {
  it('reads out each step with its status', () => {
    render(<StepList label="Import" items={[{ key: 'a', label: 'Read file', status: 'done' }, { key: 'b', label: 'Match columns', status: 'running' }, { key: 'c', label: 'Save', status: 'error', detail: 'Row 4 has no amount' }]} />)
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Read file, Done')
    expect(items[1]).toHaveTextContent('Match columns, In progress')
    expect(items[2]).toHaveTextContent('Row 4 has no amount')
  })

  it('opens a step with content', () => {
    render(<StepList items={[{ key: 'a', label: 'Search', status: 'done', content: 'Found 3 records' }]} />)
    const toggle = screen.getByRole('button', { name: /Search/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })
})
