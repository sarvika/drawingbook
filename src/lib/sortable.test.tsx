import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LiveAnnouncer } from '../components/ui'
import { DragHandle } from '../components/DragHandle'
import { applyMove, moveItem, useSortable, type SortableGroups, type SortableMove } from './sortable'

describe('moveItem and applyMove', () => {
  it('moves an item within a list', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
  })

  it('moves an item to another group and keeps the untouched groups', () => {
    const groups = { todo: ['a', 'b'], doing: ['c'], done: ['d'] }
    const next = applyMove(groups, { id: 'b', from: { group: 'todo', index: 1 }, to: { group: 'doing', index: 0 } })
    expect(next).toEqual({ todo: ['a'], doing: ['b', 'c'], done: ['d'] })
    expect(next.done).toBe(groups.done)
  })

  it('ignores a move whose source does not match', () => {
    const groups = { todo: ['a'] }
    expect(applyMove(groups, { id: 'x', from: { group: 'todo', index: 0 }, to: { group: 'todo', index: 0 } })).toBe(groups)
  })
})

const NAMES: Record<string, string> = { a: 'Order A', b: 'Order B', c: 'Order C', d: 'Order D' }

function Board({ initial, onMove, canMove }: { initial: SortableGroups; onMove?: (m: SortableMove) => void; canMove?: (m: SortableMove) => boolean }) {
  const [groups, setGroups] = useState(initial)
  const s = useSortable({
    groups,
    name: (id) => NAMES[id]!,
    groupName: (g) => g,
    canMove,
    onMove: (m) => {
      onMove?.(m)
      setGroups((g) => applyMove(g, m))
    },
  })
  return (
    <>
      {Object.entries(groups).map(([g, ids]) => (
        <ul key={g} aria-label={g} {...s.groupProps(g)}>
          {ids.map((id) => (
            <li key={id} data-testid={id} {...s.itemProps(id)}>
              <DragHandle {...s.handleProps(id)} />
              {NAMES[id]}
            </li>
          ))}
        </ul>
      ))}
      <LiveAnnouncer />
    </>
  )
}

const order = (group: string) => within(screen.getByRole('list', { name: group })).queryAllByRole('listitem').map((li) => li.textContent)

describe('useSortable from the keyboard', () => {
  it('picks up, moves and drops an item, and reads each step out', async () => {
    render(<Board initial={{ todo: ['a', 'b', 'c'] }} />)
    const handle = screen.getByRole('button', { name: 'Move Order A' })
    handle.focus()
    fireEvent.keyDown(handle, { key: ' ' })
    expect(await screen.findByText(/Picked up Order A\. Position 1 of 3\./)).toBeInTheDocument()
    expect(screen.getByTestId('a')).toHaveAttribute('data-lifted')
    fireEvent.keyDown(handle, { key: 'ArrowDown' })
    fireEvent.keyDown(handle, { key: 'ArrowDown' })
    expect(screen.getByTestId('c')).toHaveAttribute('data-drop', 'bottom')
    fireEvent.keyDown(handle, { key: ' ' })
    expect(order('todo')).toEqual(['Order B', 'Order C', 'Order A'])
    expect(await screen.findByText('Moved Order A. Position 3 of 3.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Move Order A' })).toHaveFocus()
  })

  it('puts the item back on Escape', async () => {
    const onMove = vi.fn()
    render(<Board initial={{ todo: ['a', 'b'] }} onMove={onMove} />)
    const handle = screen.getByRole('button', { name: 'Move Order A' })
    handle.focus()
    fireEvent.keyDown(handle, { key: 'Enter' })
    fireEvent.keyDown(handle, { key: 'End' })
    fireEvent.keyDown(handle, { key: 'Escape' })
    expect(onMove).not.toHaveBeenCalled()
    expect(screen.getByTestId('a')).not.toHaveAttribute('data-lifted')
    expect(await screen.findByText('Order A put back. Position 1 of 2.')).toBeInTheDocument()
  })

  it('moves to the next group with the arrow across the list, keeping the index where it can', () => {
    render(<Board initial={{ todo: ['a', 'b'], doing: ['c'], done: [] }} />)
    const handle = screen.getByRole('button', { name: 'Move Order B' })
    handle.focus()
    fireEvent.keyDown(handle, { key: ' ' })
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(screen.getByTestId('c')).toHaveAttribute('data-drop', 'bottom')
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(screen.getByRole('list', { name: 'done' })).toHaveAttribute('data-drop', 'inside')
    fireEvent.keyDown(handle, { key: ' ' })
    expect(order('todo')).toEqual(['Order A'])
    expect(order('done')).toEqual(['Order B'])
    expect(screen.getByRole('button', { name: 'Move Order B' })).toHaveFocus()
  })

  it('skips places that canMove refuses', () => {
    render(<Board initial={{ todo: ['a'], doing: ['c'], done: ['d'] }} canMove={(m) => m.to.group !== 'doing'} />)
    const handle = screen.getByRole('button', { name: 'Move Order A' })
    handle.focus()
    fireEvent.keyDown(handle, { key: ' ' })
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    fireEvent.keyDown(handle, { key: ' ' })
    expect(order('done')).toEqual(['Order A', 'Order D'])
  })

  it('cancels when the focus leaves the handle', () => {
    const onMove = vi.fn()
    render(<Board initial={{ todo: ['a', 'b'] }} onMove={onMove} />)
    const handle = screen.getByRole('button', { name: 'Move Order A' })
    handle.focus()
    fireEvent.keyDown(handle, { key: ' ' })
    fireEvent.keyDown(handle, { key: 'ArrowDown' })
    fireEvent.blur(handle)
    expect(onMove).not.toHaveBeenCalled()
  })
})

describe('useSortable with a pointer', () => {
  /** Lays the items of a list out 40px apart, 32px tall, and the list around them. */
  const layout = (group: string, left = 0) => {
    const list = screen.getByRole('list', { name: group })
    const items = within(list).queryAllByRole('listitem')
    list.getBoundingClientRect = () => new DOMRect(left, 0, 200, Math.max(40, items.length * 40))
    items.forEach((li, i) => {
      li.getBoundingClientRect = () => new DOMRect(left, i * 40, 200, 32)
    })
  }

  it('does not start a drag before the pointer moves 4px', () => {
    const onMove = vi.fn()
    render(<Board initial={{ todo: ['a', 'b'] }} onMove={onMove} />)
    layout('todo')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move Order A' }), { button: 0, clientX: 10, clientY: 16 })
    fireEvent.pointerMove(window, { clientX: 12, clientY: 17 })
    expect(screen.getByTestId('a')).not.toHaveAttribute('data-dragging')
    fireEvent.pointerUp(window)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('drags an item below another and drops it there', () => {
    render(<Board initial={{ todo: ['a', 'b', 'c'] }} />)
    layout('todo')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move Order A' }), { button: 0, clientX: 10, clientY: 16 })
    fireEvent.pointerMove(window, { clientX: 10, clientY: 70 })
    const a = screen.getByTestId('a')
    expect(a).toHaveAttribute('data-dragging')
    expect(a.style.transform).toBe('translate3d(0px, 54px, 0px)')
    expect(screen.getByTestId('c')).toHaveAttribute('data-drop', 'top')
    fireEvent.pointerUp(window)
    expect(order('todo')).toEqual(['Order B', 'Order A', 'Order C'])
  })

  it('drops into the nearest group', () => {
    render(<Board initial={{ todo: ['a', 'b'], done: ['c'] }} />)
    layout('todo')
    layout('done', 300)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move Order A' }), { button: 0, clientX: 10, clientY: 16 })
    fireEvent.pointerMove(window, { clientX: 310, clientY: 60 })
    fireEvent.pointerUp(window)
    expect(order('done')).toEqual(['Order C', 'Order A'])
  })

  it('cancels on Escape', () => {
    const onMove = vi.fn()
    render(<Board initial={{ todo: ['a', 'b'] }} onMove={onMove} />)
    layout('todo')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move Order A' }), { button: 0, clientX: 10, clientY: 16 })
    fireEvent.pointerMove(window, { clientX: 10, clientY: 70 })
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    fireEvent.pointerUp(window)
    expect(onMove).not.toHaveBeenCalled()
    expect(screen.getByTestId('a')).not.toHaveAttribute('data-dragging')
  })
})
