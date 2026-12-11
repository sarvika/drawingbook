import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Dots, Entry, FollowScroll } from './Feed'

/** Gives the scroll box a size: 100px in view out of `height`. */
function size(el: HTMLElement, height: number, top: number) {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: height })
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: 100 })
  el.scrollTop = top
}

function Feed({ items }: { items: string[] }) {
  return (
    <FollowScroll label="Activity">
      {items.map((t) => <p key={t}>{t}</p>)}
    </FollowScroll>
  )
}

describe('FollowScroll', () => {
  it('follows new content while at the end', async () => {
    const { rerender } = render(<Feed items={['a']} />)
    const log = screen.getByRole('log', { name: 'Activity' })
    size(log, 400, 300)
    fireEvent.scroll(log)
    size(log, 600, 300)
    await act(async () => rerender(<Feed items={['a', 'b']} />))
    expect(log.scrollTop).toBe(600)
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull()
  })

  it('stays put and offers a jump when scrolled up', async () => {
    const { rerender } = render(<Feed items={['a']} />)
    const log = screen.getByRole('log', { name: 'Activity' })
    size(log, 400, 50)
    fireEvent.scroll(log)
    await act(async () => rerender(<Feed items={['a', 'b']} />))
    expect(log.scrollTop).toBe(50)
    const jump = await screen.findByRole('button', { name: 'Jump to latest' })
    log.scrollTo = vi.fn()
    fireEvent.click(jump)
    expect(log.scrollTo).toHaveBeenCalledWith({ top: 400, behavior: 'smooth' })
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull()
  })
})

describe('Entry', () => {
  it('shows the author, time and body', () => {
    render(<Entry name="Maya Chen" time="2:14 PM">Shipped the order.</Entry>)
    expect(screen.getByRole('article', { name: 'Maya Chen, 2:14 PM' })).toHaveTextContent('Shipped the order.')
  })

  it('offers a retry when not sent', () => {
    const retry = vi.fn()
    render(<Entry align="end" tone="accent" status="failed" onRetry={retry}>Hello</Entry>)
    expect(screen.getByRole('alert')).toHaveTextContent('Not sent')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(retry).toHaveBeenCalled()
  })
})

describe('Dots', () => {
  it('is read out with its label', () => {
    render(<Dots label="Writing" />)
    expect(screen.getByRole('status')).toHaveTextContent('Writing')
  })
})

describe('FollowScroll layout', () => {
  it('spaces its entries 12px apart inside 16px by default, and takes a gap, a padding, grow and a height', () => {
    const { container, rerender } = render(<FollowScroll label="Log"><p>A</p></FollowScroll>)
    const content = () => screen.getByRole('log').firstElementChild!
    expect(content().className).toContain('gap-3')
    expect(content().className).toContain('p-4')
    rerender(<FollowScroll label="Log" gap={5} padding={0} grow height={192}><p>A</p></FollowScroll>)
    expect(content().className).toContain('gap-5')
    expect(content().className).toContain('p-0')
    const root = container.firstElementChild as HTMLElement
    expect(root.className).toContain('flex-1')
    expect(root.style.height).toBe('192px')
  })
})

