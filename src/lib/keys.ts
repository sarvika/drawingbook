// Keyboard shortcuts per platform. On a Mac the shortcut modifier is Command (⌘) and keys are shown as Mac symbols
// without separators (⌘K, ⇧⌘Z); on Windows and Linux it is Ctrl and keys are written out (Ctrl+K, Ctrl+Shift+Z).

type NavigatorWithUAData = Navigator & { userAgentData?: { platform?: string } }

function detectMac(): boolean {
  if (typeof navigator === 'undefined') return false
  const platform = (navigator as NavigatorWithUAData).userAgentData?.platform || navigator.platform || navigator.userAgent
  return /mac|iphone|ipad|ipod/i.test(platform)
}

/** Whether the app runs on a Mac (or an iPad or iPhone with a keyboard). */
export const isMac: boolean = detectMac()

/**
 * Whether the platform's shortcut modifier is held, without the other one: ⌘ on a Mac, Ctrl elsewhere. Ctrl on a Mac is
 * left to the text fields (Ctrl+K deletes to the end of the line, Ctrl+B moves back a character).
 */
export function isMod(e: { metaKey: boolean; ctrlKey: boolean }): boolean {
  return isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey
}

/** A key of a shortcut: a modifier, a named key, or the character on the key ('k', 'S', '/'). */
export type Key = 'mod' | 'ctrl' | 'alt' | 'shift' | 'enter' | 'esc' | 'tab' | 'delete' | 'backspace' | (string & {})

// Modifiers in the order each platform writes them: ⌃⌥⇧⌘ on a Mac, Ctrl+Alt+Shift elsewhere (where mod is Ctrl)
const ORDER: Key[] = isMac ? ['ctrl', 'alt', 'shift', 'mod'] : ['mod', 'ctrl', 'alt', 'shift']

const MAC: Record<string, string> = {
  mod: '⌘',
  ctrl: '⌃',
  alt: '⌥',
  shift: '⇧',
  enter: '↩',
  esc: '⎋',
  tab: '⇥',
  delete: '⌫',
  backspace: '⌫',
}
const MAC_SPOKEN: Record<string, string> = {
  mod: 'Command',
  ctrl: 'Control',
  alt: 'Option',
  shift: 'Shift',
  enter: 'Return',
  esc: 'Escape',
  tab: 'Tab',
  delete: 'Delete',
  backspace: 'Delete',
}
const OTHER: Record<string, string> = {
  mod: 'Ctrl',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
  enter: 'Enter',
  esc: 'Esc',
  tab: 'Tab',
  delete: 'Del',
  backspace: 'Backspace',
}
const OTHER_SPOKEN: Record<string, string> = { ...OTHER, esc: 'Escape', delete: 'Delete' }

function sorted(keys: Key[]): Key[] {
  const rank = (k: Key) => {
    const i = ORDER.indexOf(k)
    return i < 0 ? ORDER.length : i
  }
  return [...keys].sort((a, b) => rank(a) - rank(b))
}

const name = (k: Key, names: Record<string, string>) => names[k] ?? (k.length === 1 ? k.toUpperCase() : k)

/** A shortcut as shown on screen: shortcut('mod', 'k') is "⌘K" on a Mac and "Ctrl+K" elsewhere. */
export function shortcut(...keys: Key[]): string {
  const k = sorted(keys)
  return isMac ? k.map((x) => name(x, MAC)).join('') : k.map((x) => name(x, OTHER)).join('+')
}

/** A shortcut in words, for screen readers: "Command K" on a Mac and "Ctrl K" elsewhere. */
export function spokenShortcut(...keys: Key[]): string {
  return sorted(keys)
    .map((x) => name(x, isMac ? MAC_SPOKEN : OTHER_SPOKEN))
    .join(' ')
}

/** The keys of a shortcut one by one, for a key cap each: keyLabels('mod', 'k') is ['⌘', 'K'] on a Mac and ['Ctrl', 'K'] elsewhere. */
export function keyLabels(...keys: Key[]): string[] {
  return sorted(keys).map((x) => name(x, isMac ? MAC : OTHER))
}
