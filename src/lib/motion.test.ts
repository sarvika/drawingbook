import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOTION, usePresence, useReducedMotion } from './motion'

/** A matchMedia that answers `matches` for the reduced-motion query and can announce a change. */
function stubReducedMotion(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      return matches
    },
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  }))
  return {
    set(next: boolean) {
      matches = next
      listeners.forEach((l) => l())
    },
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('MOTION', () => {
  it('keeps every duration at 500 ms or less', () => {
    const durations = [MOTION.fast, MOTION.base, MOTION.slow, MOTION.skeletonDelay, MOTION.skeletonMin]
    durations.forEach((ms) => expect(ms).toBeLessThanOrEqual(500))
  })
})

describe('useReducedMotion', () => {
  it('reads the device setting', () => {
    stubReducedMotion(true)
    expect(renderHook(() => useReducedMotion()).result.current).toBe(true)
  })

  it('follows a change of the device setting', () => {
    const media = stubReducedMotion(false)
    const { result } = renderHook(() => useReducedMotion())
    expect(result.current).toBe(false)

    act(() => media.set(true))

    expect(result.current).toBe(true)
  })
})

describe('usePresence', () => {
  it('is mounted and not closing while open', () => {
    stubReducedMotion(false)
    const { result } = renderHook(() => usePresence(true))
    expect(result.current).toEqual({ mounted: true, closing: false })
  })

  it('is not mounted when it starts closed', () => {
    stubReducedMotion(false)
    const { result } = renderHook(() => usePresence(false))
    expect(result.current).toEqual({ mounted: false, closing: false })
  })

  it('stays mounted while closing, then unmounts after the exit time', () => {
    stubReducedMotion(false)
    const { result, rerender } = renderHook(({ open }) => usePresence(open, 150), { initialProps: { open: true } })

    rerender({ open: false })
    expect(result.current).toEqual({ mounted: true, closing: true })

    act(() => vi.advanceTimersByTime(149))
    expect(result.current.mounted).toBe(true)

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toEqual({ mounted: false, closing: false })
  })

  it('uses the fast duration plus 30 ms by default', () => {
    stubReducedMotion(false)
    const { result, rerender } = renderHook(({ open }) => usePresence(open), { initialProps: { open: true } })

    rerender({ open: false })
    act(() => vi.advanceTimersByTime(MOTION.fast + 29))
    expect(result.current.mounted).toBe(true)

    act(() => vi.advanceTimersByTime(1))
    expect(result.current.mounted).toBe(false)
  })

  it('unmounts at once under reduced motion', () => {
    stubReducedMotion(true)
    const { result, rerender } = renderHook(({ open }) => usePresence(open, 150), { initialProps: { open: true } })

    rerender({ open: false })
    act(() => vi.advanceTimersByTime(0))

    expect(result.current.mounted).toBe(false)
  })

  it('stays mounted when it opens again before the exit ends', () => {
    stubReducedMotion(false)
    const { result, rerender } = renderHook(({ open }) => usePresence(open, 150), { initialProps: { open: true } })

    rerender({ open: false })
    act(() => vi.advanceTimersByTime(100))
    rerender({ open: true })
    act(() => vi.advanceTimersByTime(500))

    expect(result.current).toEqual({ mounted: true, closing: false })
  })
})
