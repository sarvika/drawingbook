import { renderHook } from '@testing-library/react'
import type { MouseEvent } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useRowHighlight } from './useRowHighlight'

/** Places `el` at `top` with `height` (jsdom has no layout). */
const place = (el: Element, top: number, height = 32) => {
  el.getBoundingClientRect = () => ({ top, height, left: 0, right: 0, bottom: top + height, width: 0, x: 0, y: top, toJSON: () => ({}) })
}

let box: HTMLDivElement
let bar: HTMLSpanElement
let rows: HTMLElement[]
/** The row at `i`. */
const row = (i: number) => rows[i]!

beforeEach(() => {
  document.body.innerHTML = `
    <div id="box">
      <span id="bar"></span>
      <div class="row"><span class="cell">a</span><span class="cell">b</span></div>
      <div class="row" style="height: 40px"><span class="cell">c</span></div>
    </div>`
  box = document.querySelector('#box')!
  bar = document.querySelector('#bar')!
  rows = [...document.querySelectorAll<HTMLElement>('.row')]
  place(box, 100, 500)
  place(row(0), 100, 32)
  place(row(1), 132, 40)
})

/** The hook with its bar and box in place. */
function setup() {
  const { result } = renderHook(() => useRowHighlight('.row'))
  result.current.wrap.current = box
  result.current.bar.current = bar
  return result
}

/** The pointer moves over `target`. */
const overEvent = (target: Element) => ({ target }) as unknown as MouseEvent<HTMLElement>

describe('useRowHighlight', () => {
  it('moves the bar to the row under the pointer, sized to it', () => {
    const hook = setup()

    hook.current.over(overEvent(row(1).querySelector('.cell')!))

    expect(bar.style.transform).toBe('translate3d(0px, 32px, 0px)')
    expect(bar.style.height).toBe('40px')
    expect(bar.style.opacity).toBe('1')
  })

  it('places the bar without a glide when the pointer comes in', () => {
    const hook = setup()
    bar.style.transition = 'transform 150ms'

    hook.current.over(overEvent(row(0)))

    // The glide is turned off for the first placement and given back to the class afterwards
    expect(bar.style.transition).toBe('')
    expect(bar.style.transform).toBe('translate3d(0px, 0px, 0px)')
  })

  it('moves the bar only when the row changes', () => {
    const hook = setup()
    const [a, b] = row(0).querySelectorAll('.cell')
    hook.current.over(overEvent(a!))
    // A move by anything else stays: the bar is not touched again for the same row
    bar.style.transform = 'translate3d(0px, 999px, 0px)'

    hook.current.over(overEvent(b!))

    expect(bar.style.transform).toBe('translate3d(0px, 999px, 0px)')
  })

  it('ignores the pointer outside any row', () => {
    const hook = setup()
    hook.current.over(overEvent(box))
    expect(bar.style.opacity).toBe('')
  })

  it('hides the bar when the pointer leaves, and shows it again on the same row', () => {
    const hook = setup()
    hook.current.over(overEvent(row(0)))

    hook.current.leave()
    expect(bar.style.opacity).toBe('0')

    hook.current.over(overEvent(row(0)))
    expect(bar.style.opacity).toBe('1')
  })

  it('shows a row picked with the keyboard', () => {
    const hook = setup()
    hook.current.showRow(row(1))
    expect(bar.style.transform).toBe('translate3d(0px, 32px, 0px)')
  })

  it('does nothing before the bar is in place', () => {
    const { result } = renderHook(() => useRowHighlight('.row'))
    expect(() => result.current.showRow(row(0))).not.toThrow()
  })
})
