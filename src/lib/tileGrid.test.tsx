import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LiveAnnouncer } from '../components/ui'
import { DragHandle, ResizeHandle } from '../components/DragHandle'
import { compactTiles, fitTile, placeTile, tileOrder, useTileGrid, type Tile } from './tileGrid'

const at = (tiles: readonly Tile[], id: string) => {
  const t = tiles.find((l) => l.id === id)!
  return [t.x, t.y, t.w, t.h]
}

describe('tile layout', () => {
  it('keeps a tile inside the grid and its limits', () => {
    expect(fitTile({ id: 'a', x: 5, y: -2, w: 3, h: 1, minH: 2 }, 6)).toMatchObject({ x: 3, y: 0, w: 3, h: 2 })
    expect(fitTile({ id: 'a', x: 0, y: 0, w: 9, h: 1 }, 6)).toMatchObject({ w: 6 })
  })

  it('closes the gaps above tiles', () => {
    const tiles = compactTiles([{ id: 'a', x: 0, y: 3, w: 2, h: 1 }, { id: 'b', x: 0, y: 6, w: 2, h: 2 }])
    expect(at(tiles, 'a')).toEqual([0, 0, 2, 1])
    expect(at(tiles, 'b')).toEqual([0, 1, 2, 2])
  })

  it('moves a tile above another when it lands over the top half', () => {
    const tiles: Tile[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }, { id: 'b', x: 2, y: 0, w: 2, h: 2 }]
    const next = placeTile(tiles, { ...tiles[1]!, x: 0, y: 0 }, 4)
    expect(at(next, 'b')).toEqual([0, 0, 2, 2])
    expect(at(next, 'a')).toEqual([0, 2, 2, 2])
  })

  it('moves a tile below another when it lands past its middle', () => {
    const tiles: Tile[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }, { id: 'b', x: 0, y: 2, w: 2, h: 2 }]
    const next = placeTile(tiles, { ...tiles[0]!, y: 3 }, 4)
    expect(at(next, 'b')).toEqual([0, 0, 2, 2])
    expect(at(next, 'a')).toEqual([0, 2, 2, 2])
  })

  it('pushes the tiles under a resized tile down', () => {
    const tiles: Tile[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 1 }, { id: 'b', x: 0, y: 1, w: 4, h: 1 }]
    const next = placeTile(tiles, { ...tiles[0]!, h: 3 }, 4)
    expect(at(next, 'b')).toEqual([0, 3, 4, 1])
  })

  it('reads tiles row by row', () => {
    expect(tileOrder([{ id: 'b', x: 2, y: 0, w: 2, h: 1 }, { id: 'c', x: 0, y: 1, w: 1, h: 1 }, { id: 'a', x: 0, y: 0, w: 2, h: 1 }]).map((t) => t.id)).toEqual(['a', 'b', 'c'])
  })
})

const NAMES: Record<string, string> = { a: 'Revenue', b: 'Orders', c: 'Tasks' }

function Grid({ initial, onChange }: { initial: Tile[]; onChange?: (t: Tile[]) => void }) {
  const [tiles, setTiles] = useState(initial)
  const g = useTileGrid({
    tiles,
    columns: 4,
    rowHeight: 100,
    gap: 0,
    name: (id) => NAMES[id]!,
    onChange: (t) => {
      onChange?.(t)
      setTiles(t)
    },
  })
  return (
    <>
      <div data-testid="grid" {...g.gridProps()}>
        {tiles.map((t) => (
          <section key={t.id} data-testid={t.id} {...g.tileProps(t.id)}>
            <DragHandle {...g.moveHandleProps(t.id)} />
            <ResizeHandle {...g.resizeHandleProps(t.id)} />
          </section>
        ))}
        {g.placeholder && <div data-testid="placeholder" {...g.placeholder} />}
      </div>
      <LiveAnnouncer />
    </>
  )
}

const TWO: Tile[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 1 }, { id: 'b', x: 2, y: 0, w: 2, h: 1 }]
/** Two tiles side by side over one across the grid. */
const THREE: Tile[] = [...TWO, { id: 'c', x: 0, y: 1, w: 4, h: 1 }]

describe('useTileGrid', () => {
  it('places tiles on the grid', () => {
    render(<Grid initial={TWO} />)
    expect(screen.getByTestId('grid').style.gridTemplateColumns).toBe('repeat(4, minmax(0px, 1fr))')
    expect(screen.getByTestId('b').style.gridColumn).toBe('3 / span 2')
  })

  it('moves a tile from the keyboard and reads its place out', async () => {
    const onChange = vi.fn()
    render(<Grid initial={THREE} onChange={onChange} />)
    const handle = screen.getByRole('button', { name: 'Move Revenue' })
    handle.focus()
    fireEvent.keyDown(handle, { key: ' ' })
    expect(screen.getByTestId('a')).toHaveAttribute('data-lifted')
    fireEvent.keyDown(handle, { key: 'ArrowDown' })
    expect(screen.getByTestId('c').style.gridRow).toBe('2 / span 1')
    expect(screen.getByTestId('a').style.gridRow).toBe('3 / span 1')
    fireEvent.keyDown(handle, { key: ' ' })
    expect(onChange).toHaveBeenCalledOnce()
    expect(await screen.findByText('Revenue: column 1, row 3.')).toBeInTheDocument()
  })

  it('puts a picked-up tile back on Escape', () => {
    const onChange = vi.fn()
    render(<Grid initial={TWO} onChange={onChange} />)
    const handle = screen.getByRole('button', { name: 'Move Revenue' })
    handle.focus()
    fireEvent.keyDown(handle, { key: 'Enter' })
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    fireEvent.keyDown(handle, { key: 'Escape' })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByTestId('a').style.gridColumn).toBe('1 / span 2')
  })

  it('resizes a tile with the arrow keys on its corner', async () => {
    render(<Grid initial={TWO} />)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Resize Revenue' }), { key: 'ArrowDown' })
    expect(screen.getByTestId('a').style.gridRow).toBe('1 / span 2')
    expect(await screen.findByText('Revenue: 2 columns wide, 2 rows tall.')).toBeInTheDocument()
  })

  it('drags a tile to a new cell, showing where it will land', () => {
    render(<Grid initial={THREE} />)
    screen.getByTestId('grid').getBoundingClientRect = () => new DOMRect(0, 0, 400, 200)
    screen.getByTestId('a').getBoundingClientRect = () => new DOMRect(0, 0, 200, 100)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move Revenue' }), { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerMove(window, { clientX: 10, clientY: 230 })
    expect(screen.getByTestId('a')).toHaveAttribute('data-dragging')
    expect(screen.getByTestId('a').style.gridRow).toBe('1 / span 1')
    expect(screen.getByTestId('placeholder').style.gridRow).toBe('3 / span 1')
    fireEvent.pointerUp(window)
    expect(screen.getByTestId('a').style.gridRow).toBe('3 / span 1')
    expect(screen.queryByTestId('placeholder')).not.toBeInTheDocument()
  })
})
