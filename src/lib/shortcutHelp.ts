import { useEffect, useRef, useSyncExternalStore } from 'react'

/** One line of the shortcuts list: the key caps as shown on this platform, and what the keys do. */
export interface ShortcutRow {
  keys: string[]
  what: string
}

export interface ShortcutGroup {
  title: string
  rows: ShortcutRow[]
}

// The shortcuts list is one dialog for the whole app (Shift+K, or ? on the pages that had it). Pages add their own groups
// while they are shown; the app-wide keys are always listed.
let open = false
let groups: { id: symbol; group: ShortcutGroup }[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const setShortcutsOpen = (value: boolean) => {
  if (open === value) return
  open = value
  emit()
}

export const toggleShortcuts = () => setShortcutsOpen(!open)

export const useShortcutsOpen = (): boolean => useSyncExternalStore(subscribe, () => open, () => false)

let snapshot: ShortcutGroup[] = []
const useGroups = (): ShortcutGroup[] => useSyncExternalStore(subscribe, () => snapshot, () => snapshot)

/** Lists the page's keys in the shortcuts dialog while the page is shown. */
export function useShortcutGroup(group: ShortcutGroup | null) {
  const key = JSON.stringify(group)
  useEffect(() => {
    if (!group) return
    const id = Symbol('group')
    groups = [...groups, { id, group }]
    snapshot = groups.map((g) => g.group)
    emit()
    return () => {
      groups = groups.filter((g) => g.id !== id)
      snapshot = groups.map((g) => g.group)
      emit()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

export const usePageShortcuts = useGroups

/** Whether a modal dialog is open, so keys meant for the page leave it alone. */
const modalOpen = (): boolean => !!document.querySelector('[aria-modal="true"]')

/**
 * Runs `action` when the letter `letter` is pressed while `active`: the plain letter, or with Shift when `shift` is set.
 * Like the other page keys it does nothing while a field is being typed in, a menu, list or dialog is open, with Ctrl, ⌘
 * or Alt held (or Shift, unless `shift` is set), or when the key repeats.
 */
export function useLetterKey(letter: string, action: () => void, active = true, shift = false) {
  const latest = useRef(action)
  latest.current = action
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey !== shift || typeof e.key !== 'string') return
      if (e.key.toLowerCase() !== letter || inField(e.target) || modalOpen()) return
      e.preventDefault()
      latest.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [letter, active, shift])
}

/** Presses the first shown control marked `data-shortcut="<name>"` (Filters, Sort & group, Columns). Returns whether there was one. */
export function pressShortcut(name: string): boolean {
  if (modalOpen()) return false
  const el = [...document.querySelectorAll<HTMLElement>(`[data-shortcut="${name}"]`)].find((x) => x.getClientRects().length > 0)
  if (!el) return false
  el.click()
  return true
}

/** Opens or closes the sections of one part of the page (the groups of a list, the rows of a tree), one level at a time where they nest. */
export interface Foldable {
  expand: () => void
  collapse: () => void
}

// Every part of the shown page with sections; Shift+Down and Shift+Up open or close a level of each
const foldables = new Set<{ current: Foldable | null }>()

/** Lets Shift+Down and Shift+Up open and close the sections of a part of the page while it is shown; null while it has none. */
export function useFoldAll(foldable: Foldable | null) {
  const latest = useRef<Foldable | null>(foldable)
  useEffect(() => {
    latest.current = foldable
  })
  const active = foldable !== null
  useEffect(() => {
    if (!active) return
    const entry = latest
    foldables.add(entry)
    return () => {
      foldables.delete(entry)
    }
  }, [active])
}

/** Opens (`true`) or closes a level of sections of the page. Returns whether the page has sections and no dialog is open. */
export function foldAll(open: boolean): boolean {
  if (modalOpen() || foldables.size === 0) return false
  for (const f of [...foldables]) {
    if (open) f.current?.expand()
    else f.current?.collapse()
  }
  return true
}

/**
 * Selects the next (`1`) or previous (`-1`) tab of the page's top tab list, the first shown one outside a dialog, going
 * round at the ends and skipping unavailable tabs. Returns whether the page has tabs.
 */
export function stepPageTab(step: 1 | -1): boolean {
  if (modalOpen()) return false
  const list = [...document.querySelectorAll<HTMLElement>('[role="tablist"]')].find((x) => x.getClientRects().length > 0)
  if (!list) return false
  const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]')].filter((t) => t.getAttribute('aria-disabled') !== 'true')
  if (tabs.length === 0) return false
  const at = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')
  const next = tabs[(at + step + tabs.length) % tabs.length]
  if (next && next !== tabs[at]) next.click()
  return true
}

/** The clear functions of the `useEscapeClears` calls that are active; one Escape runs all of them. */
const escapeClears = new Set<{ clear: () => void }>()

const onEscapeClears = (e: KeyboardEvent) => {
  if (e.key !== 'Escape' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  if (inField(e.target) || modalOpen() || document.querySelector('[role="dialog"], [role="listbox"]')) return
  e.preventDefault()
  ;[...escapeClears].forEach((c) => c.clear())
}

/**
 * Escape calls `clear` while `active` (a filter is on, the list is grouped) and nothing else has taken the key: no field
 * is being typed in, no menu or dialog is open, and the page's own Escape (closing details) has not handled it. One
 * Escape runs every active `clear` on the page, so the filters and the grouping go back together.
 */
export function useEscapeClears(active: boolean, clear: () => void) {
  useEffect(() => {
    if (!active) return
    const entry = { clear }
    if (escapeClears.size === 0) window.addEventListener('keydown', onEscapeClears)
    escapeClears.add(entry)
    return () => {
      escapeClears.delete(entry)
      if (escapeClears.size === 0) window.removeEventListener('keydown', onEscapeClears)
    }
  })
}

/** Whether a key press is meant for something being typed in or a menu or dialog that is open, not for the page. A closed menu button, where focus returns after Escape, does not count. */
export const inField = (target: EventTarget | null): boolean =>
  target instanceof Element && !!target.closest('input, textarea, select, [aria-haspopup][aria-expanded=true], [role=listbox], [role=menu], [contenteditable=""], [contenteditable=true], [role=dialog], [role=alertdialog]')
