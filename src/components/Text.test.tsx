import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Heading, Text } from './Text'

describe('Text', () => {
  it('sets only the styles given, so the rest come from the parent', () => {
    render(<Text tone="muted">Ships on Friday</Text>)
    const el = screen.getByText('Ships on Friday')
    expect(el.tagName).toBe('SPAN')
    expect(el.className).toBe('text-muted')
  })

  it('takes a size, weight, mono, tabular digits, truncation and an element', () => {
    render(<Text as="p" size="sm" weight="medium" mono tabular truncate>INV-1042</Text>)
    const el = screen.getByText('INV-1042')
    expect(el.tagName).toBe('P')
    for (const cls of ['text-sm', 'font-medium', 'font-mono', 'tabular-nums', 'truncate']) expect(el.className).toContain(cls)
  })

  it('renders no class attribute without styles', () => {
    render(<Text>Plain</Text>)
    expect(screen.getByText('Plain').hasAttribute('class')).toBe(false)
  })
})

describe('Heading', () => {
  it('renders the level as the element, semibold in ink, sized by level', () => {
    render(<><Heading level={1}>Orders</Heading><Heading level={2}>Order 1042</Heading></>)
    const h1 = screen.getByRole('heading', { level: 1 })
    const h2 = screen.getByRole('heading', { level: 2 })
    expect(h1.className).toContain('text-2xl')
    expect(h2.className).toContain('text-base')
    expect(h2.className).toContain('font-semibold')
    expect(h2.className).toContain('text-ink')
  })

  it('changes the size without changing the level', () => {
    render(<Heading level={2} size="lg" id="totals">Totals</Heading>)
    const h = screen.getByRole('heading', { level: 2 })
    expect(h.className).toContain('text-lg')
    expect(h.id).toBe('totals')
  })
})

describe('Text alignment and truncation', () => {
  it('aligns the text and cuts it as a block, so it truncates inside a table cell', () => {
    render(<><Text align="center">Centered</Text><Text truncate>Long name</Text><Heading level={2} align="end">Totals</Heading></>)
    expect(screen.getByText('Centered').className).toContain('text-center')
    expect(screen.getByText('Long name').className).toContain('block')
    expect(screen.getByText('Totals').className).toContain('text-end')
  })
})
