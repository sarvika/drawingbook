import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useSortable } from '../lib/sortable'
import { useTileGrid, type Tile } from '../lib/tileGrid'
import { BoardColumn, SortableItem, SortableList, TileCard, Tiles } from './Sortable'

const NAMES: Record<string, string> = { a: 'Confirm the price list', b: 'Update the order form' }

function List() {
  const s = useSortable({ items: ['a', 'b'], name: (id) => NAMES[id]!, onMove: () => {} })
  return (
    <SortableList sortable={s} as="ol" label="Steps">
      {['a', 'b'].map((id) => <SortableItem key={id} sortable={s} id={id} actions={<button type="button">More</button>}>{NAMES[id]}</SortableItem>)}
    </SortableList>
  )
}

function Board({ items }: { items: string[] }) {
  const s = useSortable({ groups: { todo: items }, name: (id) => NAMES[id]!, onMove: () => {} })
  return (
    <BoardColumn title="To do">
      <SortableList sortable={s} group="todo" empty="No tasks">
        {items.map((id) => <SortableItem key={id} sortable={s} id={id} size="sm">{NAMES[id]}</SortableItem>)}
      </SortableList>
    </BoardColumn>
  )
}

describe('SortableList and SortableItem', () => {
  it('draws each item with a handle named after it, its content and its actions', () => {
    render(<List />)
    const list = screen.getByRole('list', { name: 'Steps' })
    expect(list.tagName).toBe('OL')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Move Confirm the price list' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'More' })).toHaveLength(2)
    expect(screen.getAllByRole('listitem')[0]!.className).toContain('h-11')
  })

  it('shows the empty text in an empty board column, named by its title', () => {
    render(<Board items={[]} />)
    expect(screen.getByRole('region', { name: 'To do' })).toBeTruthy()
    expect(screen.getByText('No tasks')).toBeTruthy()
  })

  it('leaves the empty text out once the column has items', () => {
    render(<Board items={['a']} />)
    expect(screen.queryByText('No tasks')).toBeNull()
    expect(screen.getByRole('listitem').className).toContain('items-start')
  })
})

function Grid({ fixed = false }: { fixed?: boolean }) {
  const tiles: Tile[] = [{ id: 'revenue', x: 0, y: 0, w: 2, h: 1 }]
  const grid = useTileGrid({ tiles, columns: 4, rowHeight: 96, gap: 12, onChange: () => {}, name: () => 'Revenue' })
  return <Tiles grid={grid}>{tiles.map((t) => <TileCard key={t.id} grid={grid} id={t.id} title="Revenue" fixed={fixed}>$48.2k</TileCard>)}</Tiles>
}

describe('Tiles and TileCard', () => {
  it('draws a tile with its title, move handle, content and resize corner, placed on the grid', () => {
    const { container } = render(<Grid />)
    expect((container.firstElementChild as HTMLElement).style.display).toBe('grid')
    expect(screen.getByRole('heading', { name: 'Revenue' })).toBeTruthy()
    expect(screen.getByText('$48.2k')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move Revenue' })).toBeTruthy()
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('leaves out the resize corner for a fixed tile', () => {
    render(<Grid fixed />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
