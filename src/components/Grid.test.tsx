import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AspectRatio, Column, GRID_COLUMNS, Grid, resolveOffset, resolveSpan } from './Grid'

const vars = (el: Element | null) => {
  const style = (el as HTMLElement).style
  return Object.fromEntries(['sm', 'md', 'lg'].flatMap((s) => ['tracks', 'col', 'show'].map((p) => [`${p}-${s}`, style.getPropertyValue(`--db-${p}-${s}`)])).filter(([, v]) => v))
}

describe('resolveSpan', () => {
  it('reads a bare number as the span at lg, full width below it', () => {
    expect(resolveSpan(5, GRID_COLUMNS)).toEqual({ sm: 4, md: 8, lg: 5 })
  })

  it('defaults to full width', () => {
    expect(resolveSpan(undefined, GRID_COLUMNS)).toEqual({ sm: 4, md: 8, lg: 12 })
  })

  it('carries a size left out from the next smaller one', () => {
    expect(resolveSpan({ sm: 2, lg: 6 }, GRID_COLUMNS)).toEqual({ sm: 2, md: 2, lg: 6 })
    expect(resolveSpan({ md: 4 }, GRID_COLUMNS)).toEqual({ sm: 4, md: 4, lg: 4 })
  })

  it('cuts a span to the width of its grid', () => {
    expect(resolveSpan(6, { sm: 4, md: 8, lg: 5 })).toEqual({ sm: 4, md: 8, lg: 5 })
    expect(resolveSpan({ sm: 9 }, GRID_COLUMNS)).toEqual({ sm: 4, md: 8, lg: 9 })
  })
})

describe('resolveOffset', () => {
  it('keeps the column inside the grid', () => {
    const spans = resolveSpan(8, GRID_COLUMNS)
    expect(resolveOffset(2, spans, GRID_COLUMNS)).toEqual({ sm: 0, md: 0, lg: 2 })
    expect(resolveOffset(6, spans, GRID_COLUMNS)).toEqual({ sm: 0, md: 0, lg: 4 })
  })
})

describe('Grid', () => {
  it('wraps an outer grid in its sized area, with 4, 8 and 12 columns', () => {
    const { container } = render(<Grid><Column>Orders</Column></Grid>)
    const area = container.firstElementChild
    expect(area).toHaveClass('db-grid-area')
    const grid = area?.firstElementChild ?? null
    expect(grid).toHaveAttribute('data-mode', 'narrow')
    expect(vars(grid)).toEqual({ 'tracks-sm': '4', 'tracks-md': '8', 'tracks-lg': '12' })
  })

  it('places each column per size', () => {
    const { getByText } = render(<Grid><Column span={{ md: 4, lg: 5 }} offset={{ lg: 1 }}>Revenue</Column></Grid>)
    expect(vars(getByText('Revenue'))).toEqual({
      'col-sm': 'auto / span 4', 'col-md': 'auto / span 4', 'col-lg': '2 / span 5',
      'show-sm': 'flex', 'show-md': 'flex', 'show-lg': 'flex',
    })
  })

  it('hides a column at the sizes given', () => {
    const { getByText } = render(<Grid><Column hide={['sm', 'md']}>Chart</Column></Grid>)
    const v = vars(getByText('Chart'))
    expect([v['show-sm'], v['show-md'], v['show-lg']]).toEqual(['none', 'none', 'flex'])
  })

  it('gives a grid inside a column that column\'s span, without an area of its own', () => {
    const { getByText } = render(
      <Grid>
        <Column span={7}>
          <Grid mode="wide">
            <Column span={6}>Name</Column>
          </Grid>
        </Column>
      </Grid>,
    )
    const inner = getByText('Name').parentElement
    expect(inner?.parentElement).toHaveClass('db-col')
    expect(inner).toHaveAttribute('data-mode', 'wide')
    expect(vars(inner)).toEqual({ 'tracks-sm': '4', 'tracks-md': '8', 'tracks-lg': '7' })
    expect(vars(getByText('Name'))['col-lg']).toBe('auto / span 6')
  })

  it('stretches the columns of a condensed grid', () => {
    const { container } = render(<Grid mode="condensed" showColumns as="section" aria-label="Totals"><Column>Tasks</Column></Grid>)
    const grid = container.querySelector('section')
    expect(grid).toHaveAttribute('data-align', 'stretch')
    expect(grid).toHaveAttribute('data-show-columns', 'true')
    expect(grid).toHaveAccessibleName('Totals')
  })
})

describe('AspectRatio', () => {
  it('keeps the shape it is given', () => {
    const { container } = render(<AspectRatio ratio="4:3"><img alt="" /></AspectRatio>)
    expect((container.firstElementChild as HTMLElement).style.aspectRatio).toBe('4 / 3')
  })
})

describe('Grid span', () => {
  it('places each child that is not a Column in a Column of that span, and keeps Columns as they are', () => {
    const { container } = render(<Grid span={{ md: 4, lg: 3 }}><p>A</p><p>B</p><Column span={6}><p>C</p></Column></Grid>)
    const cols = Array.from(container.querySelectorAll('.db-col'))
    expect(cols).toHaveLength(3)
    expect(vars(cols[0]!)).toMatchObject({ 'col-sm': 'auto / span 4', 'col-md': 'auto / span 4', 'col-lg': 'auto / span 3' })
    expect(vars(cols[2]!)).toMatchObject({ 'col-lg': 'auto / span 6' })
  })
})

