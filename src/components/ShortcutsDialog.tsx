import { useEffect, useMemo } from 'react'
import { Modal, Kbd } from './ui'
import { keyLabels } from '../lib/keys'
import { useRouting } from '../lib/routing'
import { foldAll, inField, pressShortcut, stepPageTab, setShortcutsOpen, toggleShortcuts, usePageShortcuts, useShortcutGroup, useShortcutsOpen, type ShortcutGroup } from '../lib/shortcutHelp'

/** How long G waits for the second key. */
const GO_TO_WINDOW_MS = 1500

/** The keys useGlobalShortcuts handles on every page. */
export const EVERYWHERE: ShortcutGroup = {
  title: 'Everywhere',
  rows: [
    { keys: keyLabels('shift', 'K'), what: 'Show or hide this list' },
    { keys: ['?'], what: 'Same, on keyboards with a ? key' },
    { keys: ['F'], what: 'Open the filters' },
    { keys: ['S'], what: 'Open sort and group' },
    { keys: ['C'], what: 'Open the columns' },
    { keys: keyLabels('shift', '↓'), what: 'Expand sections, one level at a time' },
    { keys: keyLabels('shift', '↑'), what: 'Collapse sections, one level at a time' },
    { keys: keyLabels('alt', '←'), what: 'Previous tab of the page' },
    { keys: keyLabels('alt', '→'), what: 'Next tab of the page' },
    { keys: ['Esc'], what: 'Close a dialog or menu; with none open, clear the filters' },
  ],
}

/** A page that G and a letter opens. */
export interface GoToTarget {
  label: string
  to: string
}

/**
 * The keys of every page: Shift+K or ? opens the shortcuts list (the same on Windows, Linux and Mac, and nothing while a
 * field is being typed in); G and a letter opens a page of `goTo`; F, S and C press the page's Filters, Sort and
 * Columns buttons; Shift+arrows fold sections and Alt+arrows step through tabs.
 */
export function useGlobalShortcuts(goTo: Readonly<Record<string, GoToTarget>> = {}) {
  const open = useShortcutsOpen()
  const { navigate } = useRouting()
  const targets = useMemo(() => Object.fromEntries(Object.entries(goTo).map(([k, v]) => [k.toLowerCase(), v])), [goTo])
  const goToGroup = useMemo<ShortcutGroup | null>(() => {
    const rows = Object.entries(targets).map(([letter, t]) => ({ keys: ['G', letter.toUpperCase()], what: t.label }))
    return rows.length > 0 ? { title: 'Go to a page (press G, then the letter)', rows } : null
  }, [targets])
  useShortcutGroup(goToGroup)

  // G, then a letter within a moment
  useEffect(() => {
    if (Object.keys(targets).length === 0) return
    let pending = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const clear = () => {
      pending = false
      clearTimeout(timer)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || typeof e.key !== 'string' || e.key === 'Shift') return
      if (pending) {
        clear()
        const target = targets[e.key.toLowerCase()]
        // Whatever follows G is for the go-to, not for the other shortcuts
        e.preventDefault()
        if (target && !e.shiftKey) navigate(target.to)
        return
      }
      if (e.defaultPrevented || e.shiftKey || e.key.toLowerCase() !== 'g' || inField(e.target)) return
      pending = true
      timer = setTimeout(clear, GO_TO_WINDOW_MS)
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      clear()
      window.removeEventListener('keydown', onKey, true)
    }
  }, [targets, navigate])

  // F, S and C press the page's Filters, Sort & group and Columns buttons
  useEffect(() => {
    const names: Record<string, string> = { f: 'filters', s: 'sort', c: 'columns' }
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || typeof e.key !== 'string') return
      const name = names[e.key.toLowerCase()]
      if (!name || open || inField(e.target)) return
      if (pressShortcut(name)) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Shift+Down and Shift+Up expand and collapse the sections of the page one level at a time; Alt+Left and Alt+Right
  // (Option on a Mac) step through the page's tabs. In a field the same keys select text or move by word, so they are left to it there.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || open || inField(e.target)) return
      let done = false
      if (e.shiftKey && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) done = foldAll(e.key === 'ArrowDown')
      else if (e.altKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) done = stepPageTab(e.key === 'ArrowRight' ? 1 : -1)
      if (done) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || typeof e.key !== 'string') return
      const k = e.key.toLowerCase()
      if ((k === 'k' && e.shiftKey) || e.key === '?') {
        // The list is a dialog itself, so the same keys also close it
        if (!open && inField(e.target)) return
        e.preventDefault()
        toggleShortcuts()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
}

export interface ShortcutsDialogProps {
  /** The app-wide keys, listed after the page's own. */
  groups?: readonly ShortcutGroup[]
  /** The list closes when this changes, such as the current path: a new page has its own keys. */
  resetKey?: string
}

/** The keys of the whole app and of the page that is shown. Shift+K or ? opens it (useGlobalShortcuts). */
export default function ShortcutsDialog({ groups = [EVERYWHERE], resetKey }: ShortcutsDialogProps) {
  const open = useShortcutsOpen()
  const page = usePageShortcuts()
  useEffect(() => setShortcutsOpen(false), [resetKey])
  const all = [...page, ...groups]
  return (
    <Modal open={open} width={880} title="Keyboard shortcuts" onClose={() => setShortcutsOpen(false)}>
      <div className="grid gap-x-10 gap-y-6 pb-3 md:grid-cols-2">
        {all.map((g) => (
          <section key={g.title}>
            <h3 className="mb-2 text-xs font-medium text-muted">{g.title}</h3>
            <ul className="flex flex-col gap-2">
              {g.rows.map((r) => (
                <li key={r.what} className="flex items-center gap-3 text-sm text-ink-2">
                  <span className="flex w-28 flex-none flex-wrap gap-1">{r.keys.map((x, i) => <Kbd key={`${x}${i}`}>{x}</Kbd>)}</span>
                  <span className="min-w-0">{r.what}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="border-t border-line-soft pt-3 text-xs text-subtle">Letter keys work when no field is being typed in.</p>
    </Modal>
  )
}
