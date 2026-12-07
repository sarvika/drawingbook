import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useMediaQuery } from './useMediaQuery'

/** A matchMedia whose answer is set per query, and that announces a change to the queries listening. */
function stubMedia(initial: Record<string, boolean>) {
  const answers = { ...initial }
  const listeners = new Map<string, Set<() => void>>()
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      return answers[query] ?? false
    },
    addEventListener: (_: string, l: () => void) => {
      if (!listeners.has(query)) listeners.set(query, new Set())
      listeners.get(query)!.add(l)
    },
    removeEventListener: (_: string, l: () => void) => listeners.get(query)?.delete(l),
  }))
  return {
    set(query: string, matches: boolean) {
      answers[query] = matches
      listeners.get(query)?.forEach((l) => l())
    },
    listening: (query: string) => listeners.get(query)?.size ?? 0,
  }
}

const WIDE = '(min-width: 1024px)'

describe('useMediaQuery', () => {
  it('says whether the query matches now', () => {
    stubMedia({ [WIDE]: true })
    expect(renderHook(() => useMediaQuery(WIDE)).result.current).toBe(true)
  })

  it('renders again when the answer changes', () => {
    const media = stubMedia({ [WIDE]: false })
    const { result } = renderHook(() => useMediaQuery(WIDE))

    act(() => media.set(WIDE, true))

    expect(result.current).toBe(true)
  })

  it('stops listening when the component unmounts', () => {
    const media = stubMedia({})
    const { unmount } = renderHook(() => useMediaQuery(WIDE))
    expect(media.listening(WIDE)).toBe(1)

    unmount()

    expect(media.listening(WIDE)).toBe(0)
  })
})
