import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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
})
