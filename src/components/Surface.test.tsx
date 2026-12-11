import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Surface } from './Surface'

describe('Surface', () => {
  it('is a white raised card corner with no gap by default', () => {
    render(<Surface aria-label="Frame"><p>A</p></Surface>)
    const el = screen.getByLabelText('Frame')
    for (const cls of ['bg-surface', 'shadow-card', 'rounded-float', 'gap-0', 'flex-col', 'overflow-clip']) expect(el.className).toContain(cls)
  })

  it('takes a tone, an elevation, a corner and an edge', () => {
    render(<Surface aria-label="Note" tone="warn" elevation="none" radius="control" outline clip={false}><p>A</p></Surface>)
    const el = screen.getByLabelText('Note')
    for (const cls of ['bg-warn-soft', 'rounded-control', 'ring-warn-line']) expect(el.className).toContain(cls)
    expect(el.className).not.toContain('shadow-')
    expect(el.className).not.toContain('overflow-clip')
  })

  it('lays out like a stack, with a height and rules between its sections', () => {
    render(<Surface aria-label="Chat" direction="row" height={576} divider><nav>A</nav><main>B</main></Surface>)
    const el = screen.getByLabelText('Chat')
    expect(el.className).toContain('flex-row')
    expect(el.className).toContain('items-stretch')
    expect(el.style.height).toBe('576px')
    expect(Array.from(el.children).map((c) => c.tagName)).toEqual(['NAV', 'SPAN', 'MAIN'])
    expect(el.children[1]!.className).toContain('w-px')
  })

  it('puts a separator between resizable sections, sized by their starting shares', () => {
    render(<Surface aria-label="Split" direction="row" height={320} resizable defaultSizes={[1, 3]}><nav>A</nav><main>B</main></Surface>)
    const el = screen.getByLabelText('Split')
    const handle = screen.getByRole('separator')
    expect(handle.getAttribute('aria-orientation')).toBe('vertical')
    expect(handle.getAttribute('aria-valuenow')).toBe('25')
    expect((el.children[0] as HTMLElement).style.flex).toContain('25')
    expect((el.children[2] as HTMLElement).style.flex).toContain('75')
  })

  it('moves a handle with the keyboard and returns to the starting shares on a double click', () => {
    const onResize = vi.fn()
    render(<Surface aria-label="Stack" height={400} resizable minSize={50} onResize={onResize}><section>A</section><section>B</section></Surface>)
    const el = screen.getByLabelText('Stack')
    const [first, , second] = Array.from(el.children) as HTMLElement[]
    for (const [pane, height] of [[first, 200], [second, 200]] as const) {
      pane!.getBoundingClientRect = () => ({ width: 0, height, top: 0, left: 0, right: 0, bottom: height, x: 0, y: 0, toJSON: () => ({}) })
    }
    const handle = screen.getByRole('separator')
    expect(handle.getAttribute('aria-orientation')).toBe('horizontal')
    fireEvent.keyDown(handle, { key: 'ArrowDown', shiftKey: true })
    expect(onResize).toHaveBeenLastCalledWith([70, 30])
    fireEvent.keyDown(handle, { key: 'Home' })
    expect(onResize).toHaveBeenLastCalledWith([12.5, 87.5])
    fireEvent.doubleClick(handle)
    expect(onResize).toHaveBeenLastCalledWith([50, 50])
  })
})
