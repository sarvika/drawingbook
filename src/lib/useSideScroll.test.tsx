import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SideScrollBar from '../components/SideScrollBar'
import { PINNED, useSideScroll } from './useSideScroll'

function Table() {
  const side = useSideScroll()
  return (
    <>
      <div ref={side.viewport} data-testid="viewport">
        <div ref={side.content} data-testid="content" style={side.style}>
          <table><tbody><tr><td style={PINNED}>First</td><td><button type="button">Far</button></td></tr></tbody></table>
        </div>
      </div>
      <SideScrollBar scroll={side} />
    </>
  )
}

/** A viewport `view` wide over a table `full` wide. */
const size = (view: number, full: number) => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(view)
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(full)
}

const wheel = (deltaX: number, deltaY = 0, shiftKey = false) => {
  const e = new WheelEvent('wheel', { deltaX, deltaY, shiftKey, cancelable: true, bubbles: true })
  act(() => { screen.getByTestId('viewport').dispatchEvent(e) })
  return e
}

const moved = () => screen.getByTestId('content').style.transform

afterEach(() => vi.restoreAllMocks())

describe('useSideScroll', () => {
  it('hides the scrollbar and leaves the wheel to the page while the table fits', () => {
    size(800, 800)
    render(<Table />)

    expect(screen.getByTestId('side-scrollbar')).not.toBeVisible()
    expect(wheel(50).defaultPrevented).toBe(false)
    expect(moved()).toBe('')
  })

  it('moves a wide table sideways with a sideways wheel or Shift and the wheel, up to its edge', () => {
    size(800, 1000)
    render(<Table />)
    expect(screen.getByTestId('side-scrollbar')).toBeVisible()

    expect(wheel(120).defaultPrevented).toBe(true)
    expect(moved()).toBe('translateX(-120px)')
    expect(screen.getByTestId('content').style.getPropertyValue('--sx')).toBe('120px')

    wheel(0, 500, true)
    expect(moved()).toBe('translateX(-200px)')

    // At the edge the turn is left to the page
    expect(wheel(40).defaultPrevented).toBe(false)
  })

  it('leaves an up-and-down turn of the wheel to the page', () => {
    size(800, 1000)
    render(<Table />)

    expect(wheel(0, 120).defaultPrevented).toBe(false)
    expect(moved()).toBe('')
  })

  it('moves the table with its scrollbar', () => {
    size(800, 1000)
    render(<Table />)

    const bar = screen.getByTestId('side-scrollbar')
    bar.scrollLeft = 90
    fireEvent.scroll(bar)

    expect(moved()).toBe('translateX(-90px)')
  })

  it('brings into view what focus moves to beside the visible part', () => {
    size(800, 1000)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this.tagName === 'BUTTON' ? { left: 850, right: 900 } : { left: 0, right: 800 }) as DOMRect
    })
    render(<Table />)

    act(() => screen.getByRole('button', { name: 'Far' }).focus())

    expect(moved()).toBe('translateX(-100px)')
  })
})
