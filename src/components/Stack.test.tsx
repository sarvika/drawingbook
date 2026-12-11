import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Stack } from './Stack'

describe('Stack', () => {
  it('is a column 12px apart by default, a row 8px apart and centered as a row', () => {
    const { container } = render(<><Stack><p>A</p></Stack><Stack direction="row"><p>B</p></Stack></>)
    const [column, row] = Array.from(container.children) as [Element, Element]
    expect(column.className).toContain('flex-col')
    expect(column.className).toContain('gap-3')
    expect(column.className).toContain('items-stretch')
    expect(row.className).toContain('flex-row')
    expect(row.className).toContain('gap-2')
    expect(row.className).toContain('items-center')
  })

  it('takes a gap, placement, wrap and grow', () => {
    const { container } = render(<Stack direction="row" gap={6} align="baseline" justify="between" wrap grow><p>A</p></Stack>)
    const el = container.firstElementChild!
    for (const cls of ['gap-6', 'items-baseline', 'justify-between', 'flex-wrap', 'flex-1', 'min-w-0']) expect(el.className).toContain(cls)
  })

  it('draws a hidden rule between children, not before the first or after the last', () => {
    const { container } = render(<Stack divider><p>A</p>{false}<p>B</p><p>C</p></Stack>)
    const kids = Array.from(container.firstElementChild!.children)
    expect(kids.map((k) => k.tagName)).toEqual(['P', 'SPAN', 'P', 'SPAN', 'P'])
    expect(kids[1]!.getAttribute('aria-hidden')).toBe('true')
    expect(kids[1]!.className).toContain('h-px')
  })

  it('draws vertical rules in a row, and list items in a list', () => {
    const { container } = render(<Stack as="ul" direction="row" divider><li>A</li><li>B</li></Stack>)
    const list = container.querySelector('ul')!
    expect(list.children[1]!.tagName).toBe('LI')
    expect(list.children[1]!.className).toContain('w-px')
  })

  it('passes other attributes on', () => {
    const { getByLabelText } = render(<Stack as="section" aria-label="Totals"><p>A</p></Stack>)
    expect(getByLabelText('Totals').tagName).toBe('SECTION')
  })
})
