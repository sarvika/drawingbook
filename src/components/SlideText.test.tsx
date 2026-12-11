import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SlideText from './SlideText'

/** A matchMedia where the reduced-motion query matches when `reduced` is true. */
const stubReducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: reduced, addEventListener: () => {}, removeEventListener: () => {} }))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SlideText', () => {
  it('shows the value', () => {
    stubReducedMotion(false)

    render(<SlideText value="March" order={3} />)

    expect(screen.getByText('March')).toBeInTheDocument()
  })

  it('keeps the old value, hidden from screen readers, while it slides away', () => {
    stubReducedMotion(false)
    const { rerender } = render(<SlideText value="March" order={3} />)

    rerender(<SlideText value="April" order={4} />)

    expect(screen.getByText('April')).not.toHaveAttribute('aria-hidden')
    expect(screen.getByText('March')).toHaveAttribute('aria-hidden')

    act(() => {
      vi.advanceTimersByTime(170)
    })
    expect(screen.queryByText('March')).not.toBeInTheDocument()
    expect(screen.getByText('April')).toBeInTheDocument()
  })

  it('just changes the text under reduced motion', () => {
    stubReducedMotion(true)
    const { rerender } = render(<SlideText value="2026" order={2026} />)

    rerender(<SlideText value="2025" order={2025} />)

    expect(screen.getByText('2025')).toBeInTheDocument()
    expect(screen.queryByText('2026')).not.toBeInTheDocument()
  })
})

describe('SlideText width', () => {
  it('keeps a fixed width with the text centered', () => {
    const { container } = render(<SlideText value="Week 3" order={3} width={96} />)
    const box = container.firstElementChild as HTMLElement
    expect(box.style.width).toBe('96px')
    expect(box.className).toContain('text-center')
  })
})

