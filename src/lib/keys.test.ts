import { afterEach, describe, expect, it, vi } from 'vitest'

// isMac is read once when the module loads, so each platform loads a fresh copy of the module
const load = async (platform: string, userAgentData?: { platform?: string }) => {
  vi.resetModules()
  vi.stubGlobal('navigator', { platform, userAgent: '', userAgentData })
  return import('./keys')
}

afterEach(() => {
  vi.resetModules()
})

describe('on a Mac', () => {
  it('detects the platform from navigator.platform or userAgentData', async () => {
    expect((await load('MacIntel')).isMac).toBe(true)
    expect((await load('iPad')).isMac).toBe(true)
    expect((await load('', { platform: 'macOS' })).isMac).toBe(true)
  })

  it('uses Command as the modifier, not Control', async () => {
    const { isMod } = await load('MacIntel')
    expect(isMod({ metaKey: true, ctrlKey: false })).toBe(true)
    expect(isMod({ metaKey: false, ctrlKey: true })).toBe(false)
    expect(isMod({ metaKey: true, ctrlKey: true })).toBe(false)
    expect(isMod({ metaKey: false, ctrlKey: false })).toBe(false)
  })

  it('shows symbols in Mac order without separators', async () => {
    const { shortcut } = await load('MacIntel')
    expect(shortcut('mod', 'k')).toBe('⌘K')
    expect(shortcut('mod', 'shift', 'z')).toBe('⇧⌘Z')
    expect(shortcut('shift', 'alt', 'ctrl', 'mod', 'p')).toBe('⌃⌥⇧⌘P')
    expect(shortcut('esc')).toBe('⎋')
    expect(shortcut('mod', 'enter')).toBe('⌘↩')
  })

  it('spells out the keys for screen readers', async () => {
    const { spokenShortcut } = await load('MacIntel')
    expect(spokenShortcut('mod', 'k')).toBe('Command K')
    expect(spokenShortcut('mod', 'shift', 'backspace')).toBe('Shift Command Delete')
  })
})

describe('on Windows and Linux', () => {
  it('detects the platform', async () => {
    expect((await load('Win32')).isMac).toBe(false)
    expect((await load('Linux x86_64')).isMac).toBe(false)
  })

  it('uses Ctrl as the modifier, not Meta', async () => {
    const { isMod } = await load('Win32')
    expect(isMod({ metaKey: false, ctrlKey: true })).toBe(true)
    expect(isMod({ metaKey: true, ctrlKey: false })).toBe(false)
    expect(isMod({ metaKey: true, ctrlKey: true })).toBe(false)
  })

  it('writes the keys out joined with +', async () => {
    const { shortcut } = await load('Win32')
    expect(shortcut('mod', 'k')).toBe('Ctrl+K')
    expect(shortcut('shift', 'alt', 'ctrl', 'p')).toBe('Ctrl+Alt+Shift+P')
    // mod is Ctrl here, so it comes first
    expect(shortcut('mod', 'shift', 'z')).toBe('Ctrl+Shift+Z')
    expect(shortcut('alt', 'mod', 'n')).toBe('Ctrl+Alt+N')
    expect(shortcut('delete')).toBe('Del')
    expect(shortcut('backspace')).toBe('Backspace')
    expect(shortcut('/')).toBe('/')
  })

  it('spells out the keys for screen readers', async () => {
    const { spokenShortcut } = await load('Linux x86_64')
    expect(spokenShortcut('mod', 'k')).toBe('Ctrl K')
    expect(spokenShortcut('shift', 'mod', 'z')).toBe('Ctrl Shift Z')
    expect(spokenShortcut('esc')).toBe('Escape')
    expect(spokenShortcut('delete')).toBe('Delete')
  })
})
