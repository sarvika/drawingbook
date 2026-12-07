import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type ThemeModule = typeof import('./theme')

/** A matchMedia where the dark color scheme matches when `dark` is true; reduced motion never matches. */
function stubMedia(dark = false) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: dark && query.includes('dark'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

// The module keeps the unsaved choice and whether it started: each test loads a fresh copy on a clean page
let theme: ThemeModule

beforeEach(async () => {
  vi.resetModules()
  stubMedia()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.style.colorScheme = ''
  document.head.innerHTML = '<meta name="theme-color" content="">'
  theme = await import('./theme')
})

const pageTheme = () => document.documentElement.dataset.theme
const barColor = () => document.querySelector('meta[name="theme-color"]')?.getAttribute('content')

describe('storedTheme', () => {
  it('is Light when nothing is saved', () => {
    expect(theme.storedTheme()).toBe('light')
  })

  it('reads a saved Dark choice', () => {
    localStorage.setItem(theme.THEME_KEY, 'dark')
    expect(theme.storedTheme()).toBe('dark')
  })

  it('is Light for an unknown saved value', () => {
    localStorage.setItem(theme.THEME_KEY, 'sepia')
    expect(theme.storedTheme()).toBe('light')
  })

  it('reads the earlier "system" value as the device setting', () => {
    localStorage.setItem(theme.THEME_KEY, 'system')
    stubMedia(true)
    expect(theme.storedTheme()).toBe('dark')
    stubMedia(false)
    expect(theme.storedTheme()).toBe('light')
  })

  it('is Light when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(theme.storedTheme()).toBe('light')
  })
})

describe('setTheme', () => {
  it('saves Dark and puts it on the page', () => {
    theme.setTheme('dark')

    expect(localStorage.getItem(theme.THEME_KEY)).toBe('dark')
    expect(pageTheme()).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(barColor()).toBe(theme.THEME_COLOR.dark)
  })

  it('removes the saved value for Light, the default', () => {
    localStorage.setItem(theme.THEME_KEY, 'dark')

    theme.setTheme('light')

    expect(localStorage.getItem(theme.THEME_KEY)).toBeNull()
    expect(pageTheme()).toBe('light')
    expect(barColor()).toBe(theme.THEME_COLOR.light)
  })

  it('keeps the choice for this visit when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    theme.setTheme('dark')

    expect(theme.storedTheme()).toBe('dark')
    expect(pageTheme()).toBe('dark')
  })

  it('applies the theme inside a view transition when the browser has them', () => {
    const start = vi.fn((apply: () => void) => {
      apply()
      return { ready: new Promise<void>(() => {}) }
    })
    Object.assign(document, { startViewTransition: start })
    try {
      theme.setTheme('dark')
    } finally {
      delete (document as { startViewTransition?: unknown }).startViewTransition
    }

    expect(start).toHaveBeenCalledOnce()
    expect(pageTheme()).toBe('dark')
  })
})

describe('initTheme', () => {
  it('puts the saved theme on the page', () => {
    localStorage.setItem(theme.THEME_KEY, 'dark')

    theme.initTheme()

    expect(pageTheme()).toBe('dark')
  })

  it('follows a change made in another tab', () => {
    theme.initTheme()
    localStorage.setItem(theme.THEME_KEY, 'dark')

    window.dispatchEvent(new StorageEvent('storage', { key: theme.THEME_KEY }))

    expect(pageTheme()).toBe('dark')
  })

  it('ignores a change of another stored value', () => {
    theme.initTheme()
    localStorage.setItem(theme.THEME_KEY, 'dark')

    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))

    expect(pageTheme()).toBe('light')
  })
})

describe('useTheme', () => {
  it('gives the theme in use and renders again when it changes', () => {
    const { result } = renderHook(() => theme.useTheme())
    expect(result.current.theme).toBe('light')

    act(() => result.current.setTheme('dark'))

    expect(result.current.theme).toBe('dark')
  })
})
