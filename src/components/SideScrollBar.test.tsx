import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { SideScroll } from '../lib/useSideScroll'
import SideScrollBar from './SideScrollBar'

const scroll = (over: Partial<SideScroll> = {}): SideScroll => ({
  viewport: { current: null },
  content: { current: null },
  style: {},
  x: 0,
  wide: true,
  atEnd: false,
  full: 1200,
  bar: { current: null },
  onBar: vi.fn(),
  ...over,
})

describe('SideScrollBar', () => {
  it('spans the width of the table and moves it when scrolled', () => {
    const s = scroll()
    render(<SideScrollBar scroll={s} />)

    const bar = screen.getByTestId('side-scrollbar')
    expect(bar).toBeVisible()
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('1200px')

    bar.scrollLeft = 300
    fireEvent.scroll(bar)
    expect(s.onBar).toHaveBeenCalledWith(300)
  })

  it('is hidden while the table fits', () => {
    render(<SideScrollBar scroll={scroll({ wide: false })} />)
    expect(screen.getByTestId('side-scrollbar')).not.toBeVisible()
  })
})
