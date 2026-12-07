import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useLazyRows } from './useLazyRows'

/** The observers the hook made, so a test can bring the end of the list into view. */
let observers: FakeObserver[] = []

class FakeObserver {
  observed: Element[] = []
  disconnected = false

  constructor(
    readonly callback: (entries: { isIntersecting: boolean }[]) => void,
    readonly options: IntersectionObserverInit,
  ) {
    observers.push(this)
  }

  observe(el: Element) {
    this.observed.push(el)
  }

  disconnect() {
    this.disconnected = true
  }

  /** The watched element comes near the bottom of the screen (or leaves it). */
  fire(isIntersecting = true) {
    this.callback([{ isIntersecting }])
  }
}

beforeEach(() => {
  observers = []
  vi.stubGlobal('IntersectionObserver', FakeObserver)
})

const latest = () => observers[observers.length - 1]!

describe('useLazyRows', () => {
  it('shows the first step of rows', () => {
    const { result } = renderHook(() => useLazyRows(120, 50))
    expect(result.current.count).toBe(50)
    expect(result.current.hasMore).toBe(true)
  })

  it('shows all rows of a list shorter than a step', () => {
    const { result } = renderHook(() => useLazyRows(20, 50))
    expect(result.current.count).toBe(20)
    expect(result.current.hasMore).toBe(false)
  })

  it('shows one step more each time, up to the total', () => {
    const { result } = renderHook(() => useLazyRows(120, 50))

    act(() => result.current.more())
    expect(result.current.count).toBe(100)
    expect(result.current.hasMore).toBe(true)

    act(() => result.current.more())
    expect(result.current.count).toBe(120)
    expect(result.current.hasMore).toBe(false)
  })

  it('makes sure enough rows are shown for a row further down, and never fewer', () => {
    const { result } = renderHook(() => useLazyRows(500, 50))

    act(() => result.current.ensure(180))
    expect(result.current.count).toBe(180)

    act(() => result.current.ensure(10))
    expect(result.current.count).toBe(180)
  })

  it('starts again from the first step for another list', () => {
    const { result, rerender } = renderHook(({ key }) => useLazyRows(500, 50, key), { initialProps: { key: 'a' } })
    act(() => result.current.more())
    expect(result.current.count).toBe(100)

    rerender({ key: 'b' })

    expect(result.current.count).toBe(50)
  })

  it('shows more rows when the end of the list comes into view, 300px early', () => {
    const { result } = renderHook(() => useLazyRows(120, 50))
    const end = document.createElement('div')

    act(() => result.current.sentinel(end))
    expect(latest().observed).toEqual([end])
    expect(latest().options.rootMargin).toBe('300px')

    act(() => latest().fire())

    expect(result.current.count).toBe(100)
  })

  it('does not show more while the end is out of view', () => {
    const { result } = renderHook(() => useLazyRows(120, 50))
    act(() => result.current.sentinel(document.createElement('div')))

    act(() => latest().fire(false))

    expect(result.current.count).toBe(50)
  })

  it('does not watch when every row is shown', () => {
    const { result } = renderHook(() => useLazyRows(20, 50))
    act(() => result.current.sentinel(document.createElement('div')))
    expect(observers).toHaveLength(0)
  })

  it('stops watching when the end element goes away', () => {
    const { result } = renderHook(() => useLazyRows(120, 50))
    act(() => result.current.sentinel(document.createElement('div')))
    const first = latest()

    act(() => result.current.sentinel(null))

    expect(first.disconnected).toBe(true)
  })

  it('stops watching when the component unmounts', () => {
    const { result, unmount } = renderHook(() => useLazyRows(120, 50))
    act(() => result.current.sentinel(document.createElement('div')))

    unmount()

    expect(latest().disconnected).toBe(true)
  })
})
