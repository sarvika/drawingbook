import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SideScrollArea from './SideScrollArea'

const wide = () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(1000)
}

const show = () =>
  render(
    <SideScrollArea footer={<p>Showing 50 of 120</p>}>
      <table><tbody><tr><td>Cell</td></tr></tbody></table>
    </SideScrollArea>,
  )

/** The element that holds the table and moves sideways. */
const content = () => screen.getByRole('table').parentElement!

afterEach(() => vi.restoreAllMocks())

describe('SideScrollArea', () => {
  it('clips the table sideways without a scroll area, so the page scrolls', () => {
    show()
    const area = content().parentElement!
    expect(area).toHaveClass('overflow-x-clip')
    expect(area).not.toHaveClass('overflow-auto')
  })

  it('keeps the footer at the bottom of the window', () => {
    show()
    expect(screen.getByText('Showing 50 of 120').parentElement).toHaveClass('sticky', 'bottom-0')
  })

  it('marks the table once it has moved', () => {
    wide()
    show()
    expect(content()).not.toHaveAttribute('data-scrolled')

    act(() => { content().parentElement!.dispatchEvent(new WheelEvent('wheel', { deltaX: 200, cancelable: true, bubbles: true })) })

    expect(content()).toHaveAttribute('data-scrolled', 'true')
  })
})
