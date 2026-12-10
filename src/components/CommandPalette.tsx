import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Command } from 'cmdk'
import { CornerDownLeft, type LucideIcon } from 'lucide-react'
import { usePresence } from '../lib/motion'
import { isMod, shortcut } from '../lib/keys'
import { useRouting } from '../lib/routing'

/** One row of the palette: it opens an address or runs an action. */
export interface CommandItem {
  /** Unique within its group. */
  id: string
  label: string
  icon?: LucideIcon
  /** Shown instead of the icon and label, such as an avatar with a name. `label` is still what is searched. */
  render?: ReactNode
  /** More words the search matches. */
  keywords?: string
  /** A note at the right end of the row. */
  hint?: string
  to?: string
  onSelect?: () => void
}

export interface CommandGroup {
  heading: string
  items: readonly CommandItem[]
  /** Listed only once something is typed: long lists (people, records) that would bury the pages. */
  searchOnly?: boolean
  /**
   * False for items that already match the typed text, such as results the app loaded for it: the palette shows them
   * as given instead of filtering them again. Default true.
   */
  filter?: boolean
}

export interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groups: readonly CommandGroup[]
  /** The name of the dialog for screen readers. */
  label?: string
  placeholder?: string
  /** ⌘K (Ctrl+K elsewhere) opens and closes it. */
  hotkey?: boolean
  /** Called on every change of the typed text, and with an empty string when the palette closes itself. */
  onSearchChange?: (search: string) => void
  /** Results are being loaded: a Searching row shows in place of No results. */
  loading?: boolean
}

/** Jump to any page or record, or run a command. Opens with ⌘K on a Mac, Ctrl+K elsewhere. */
export default function CommandPalette({ open, onOpenChange, groups, label = 'Search', placeholder = 'Search…', hotkey = true, onSearchChange, loading = false }: CommandPaletteProps) {
  const { navigate } = useRouting()
  const [search, setSearchState] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  // The typed text is cleared whenever the palette closes, also when the app closes it
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) setSearchState('')
  }
  const setSearch = (value: string) => {
    setSearchState(value)
    onSearchChange?.(value)
  }

  useEffect(() => {
    if (!hotkey) return
    const onKey = (e: KeyboardEvent) => {
      if (isMod(e) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open && search) onSearchChange?.('')
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hotkey, open, onOpenChange, onSearchChange, search])

  const presence = usePresence(open)
  if (!presence.mounted) return null
  const close = () => {
    onOpenChange(false)
    if (search) setSearch('')
  }
  const choose = (i: CommandItem) => {
    close()
    if (i.onSelect) i.onSelect()
    else if (i.to) navigate(i.to)
  }
  const shown = groups.filter((g) => g.items.length > 0 && (!g.searchOnly || search))
  const item = 'flex cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-2 text-sm text-ink-2 data-[selected=true]:bg-hover data-[selected=true]:text-ink'
  const group = 'px-1 pb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-subtle'

  return (
    <div className="overlay-in fixed inset-0 z-50 flex items-start justify-center bg-scrim/25 p-4 pt-[12vh] backdrop-blur-[2px]" data-closing={presence.closing || undefined} onMouseDown={close}>
      <Command
        label={label}
        data-closing={presence.closing || undefined}
        className="dialog-in w-full max-w-[560px] overflow-hidden rounded-control bg-surface shadow-dialog ring-1 ring-hairline"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && close()}
      >
        <Command.Input autoFocus value={search} onValueChange={setSearch} placeholder={placeholder} className="h-12 w-full border-b border-line px-4 text-lg outline-none" />
        <Command.List className="max-h-[360px] overflow-y-auto py-1">
          {!loading && !shown.some((g) => g.filter === false) && <Command.Empty className="px-4 py-8 text-center text-sm text-subtle">No results</Command.Empty>}
          {shown.map((g) => (
            <Command.Group key={g.heading} heading={g.heading} className={group} forceMount={g.filter === false}>
              {g.items.map((i) => (
                <Command.Item key={i.id} value={`${g.heading} ${i.id} ${i.label} ${i.keywords ?? ''}`} onSelect={() => choose(i)} className={item} forceMount={g.filter === false}>
                  {i.render ?? (
                    <>
                      {i.icon && <i.icon className="size-4 text-subtle" aria-hidden />}
                      {i.label}
                    </>
                  )}
                  {i.hint && <span className="ml-auto text-xs text-subtle">{i.hint}</span>}
                </Command.Item>
              ))}
            </Command.Group>
          ))}
          {loading && (
            <Command.Loading label="Searching" className="flex items-center gap-2 px-4 py-3 text-sm text-subtle">
              <span className="size-3.5 animate-spin rounded-full border-2 border-accent border-r-transparent motion-reduce:animate-none motion-reduce:border-r-accent/40" aria-hidden />
              Searching…
            </Command.Loading>
          )}
        </Command.List>
        <div className="flex items-center gap-1.5 border-t border-line-soft bg-panel px-4 py-2 text-xs text-subtle">
          <CornerDownLeft className="size-3.5" aria-hidden /> to open · {shortcut('esc')} to close
        </div>
      </Command>
    </div>
  )
}

export interface CommandSearchOptions {
  /** Milliseconds to wait after the last key before loading. Default 200. */
  delay?: number
  /** Fewer typed characters than this load nothing. Default 1. */
  minLength?: number
}

export interface CommandSearch {
  /** Pass to the palette's `onSearchChange`. */
  onSearchChange: (search: string) => void
  /** Pass to the palette's `loading`. */
  loading: boolean
  /** The loaded groups, marked `filter: false`. Add them to the palette's groups. */
  groups: readonly CommandGroup[]
  /** What the last load threw, if it failed. */
  error: unknown
}

/**
 * Loads palette results for the typed text, such as records from a server. It waits for a pause in typing, cancels
 * the load of older text through the signal, and drops answers that arrive for older text.
 */
export function useCommandSearch(
  load: (search: string, signal: AbortSignal) => Promise<readonly CommandGroup[]>,
  { delay = 200, minLength = 1 }: CommandSearchOptions = {},
): CommandSearch {
  const [search, setSearch] = useState('')
  const [result, setResult] = useState<{ search: string; groups: readonly CommandGroup[]; error: unknown }>({ search: '', groups: [], error: undefined })
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const query = search.trim()
  const active = query.length >= minLength

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadRef.current(query, controller.signal).then(
        (groups) => !controller.signal.aborted && setResult({ search: query, groups, error: undefined }),
        (error: unknown) => !controller.signal.aborted && setResult({ search: query, groups: [], error }),
      )
    }, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, active, delay])

  const groups = useMemo(() => result.groups.map((g) => ({ ...g, filter: false })), [result.groups])
  return {
    onSearchChange: setSearch,
    loading: active && result.search !== query,
    groups: active ? groups : [],
    error: active ? result.error : undefined,
  }
}
