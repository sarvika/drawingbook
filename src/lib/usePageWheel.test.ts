import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePageWheel } from './usePageWheel'

/** The table's own scroll area, with scrollBy recorded (jsdom has no layout). */
let table: HTMLElement & { scrollBy: ReturnType<typeof vi.fn> }
/** A part of the page beside the table that cannot scroll. */
let margin: HTMLElement

beforeEach(() => {
  table = Object.assign(document.createElement('div'), { scrollBy: vi.fn() })
  Object.defineProperty(table, 'clientHeight', { value: 400 })
  margin = document.createElement('div')
  document.body.append(table, margin)
})

afterEach(() => {
  document.body.innerHTML = ''
})

/** Uses the hook for the table; returns the unmount. */
const attach = (el: HTMLElement = table) => renderHook(() => usePageWheel({ current: el })).unmount

/** Turns the wheel over `target`. */
const wheel = (target: Element, init: WheelEventInit) => target.dispatchEvent(new WheelEvent('wheel', { bubbles: true, ...init }))

/** Gives `el` its own scroll area with room to scroll down. */
function scrollable(el: HTMLElement) {
  el.style.overflowY = 'auto'
  Object.defineProperty(el, 'clientHeight', { value: 100 })
  Object.defineProperty(el, 'scrollHeight', { value: 500 })
}

describe('usePageWheel', () => {
  it('scrolls the table when the wheel turns over the margin', () => {
    attach()
    wheel(margin, { deltaY: 120 })
    expect(table.scrollBy).toHaveBeenCalledWith({ top: 120 })
  })

  it('scrolls by lines and by pages as the wheel reports them', () => {
    attach()
    wheel(margin, { deltaY: 3, deltaMode: 1 })
    expect(table.scrollBy).toHaveBeenLastCalledWith({ top: 48 })

    wheel(margin, { deltaY: 1, deltaMode: 2 })
    expect(table.scrollBy).toHaveBeenLastCalledWith({ top: 400 })
  })

  it('leaves the table to scroll itself when the wheel is over it', () => {
    attach()
    wheel(table, { deltaY: 120 })
    expect(table.scrollBy).not.toHaveBeenCalled()
  })

  it('leaves zoom (Ctrl + wheel) and sideways scrolling alone', () => {
    attach()
    wheel(margin, { deltaY: 120, ctrlKey: true })
    wheel(margin, { deltaY: 10, deltaX: 50 })
    expect(table.scrollBy).not.toHaveBeenCalled()
  })

  it('leaves side panels, dialogs, menus and lists alone', () => {
    attach()
    ;['aside', '[role="dialog"]', '[role="menu"]', '[role="listbox"]'].forEach((kind) => {
      const box = kind === 'aside' ? document.createElement('aside') : document.createElement('div')
      if (kind !== 'aside') box.setAttribute('role', kind.slice(7, -2))
      const inner = document.createElement('span')
      box.append(inner)
      document.body.append(box)
      wheel(inner, { deltaY: 120 })
    })
    expect(table.scrollBy).not.toHaveBeenCalled()
  })

  it('leaves a box that can scroll itself in that direction', () => {
    scrollable(margin)
    attach()
    wheel(margin, { deltaY: 120 })
    expect(table.scrollBy).not.toHaveBeenCalled()
  })

  it('scrolls the table when the box under the wheel is already at its end', () => {
    scrollable(margin)
    attach()
    wheel(margin, { deltaY: -120 })
    expect(table.scrollBy).toHaveBeenCalledWith({ top: -120 })
  })

  it('does nothing while two elements on the page use it', () => {
    const other = document.createElement('div')
    document.body.append(other)
    attach()
    attach(other)
    wheel(margin, { deltaY: 120 })
    expect(table.scrollBy).not.toHaveBeenCalled()
  })

  it('stops when the component unmounts', () => {
    const unmount = attach()
    unmount()
    wheel(margin, { deltaY: 120 })
    expect(table.scrollBy).not.toHaveBeenCalled()
  })
})
