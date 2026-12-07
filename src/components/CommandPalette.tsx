import { useEffect, useState, type ReactNode } from 'react'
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
}

/** Jump to any page or record, or run a command. Opens with ⌘K on a Mac, Ctrl+K elsewhere. */
export default function CommandPalette({ open, onOpenChange, groups, label = 'Search', placeholder = 'Search…', hotkey = true }: CommandPaletteProps) {
  const { navigate } = useRouting()
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!hotkey) return
    const onKey = (e: KeyboardEvent) => {
      if (isMod(e) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hotkey, open, onOpenChange])

  const presence = usePresence(open)
  if (!presence.mounted) return null
  const close = () => {
    onOpenChange(false)
    setSearch('')
  }
  const choose = (i: CommandItem) => {
    close()
    if (i.onSelect) i.onSelect()
    else if (i.to) navigate(i.to)
  }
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
          <Command.Empty className="px-4 py-8 text-center text-sm text-subtle">No results</Command.Empty>
          {groups
            .filter((g) => g.items.length > 0 && (!g.searchOnly || search))
            .map((g) => (
              <Command.Group key={g.heading} heading={g.heading} className={group}>
                {g.items.map((i) => (
                  <Command.Item key={i.id} value={`${g.heading} ${i.id} ${i.label} ${i.keywords ?? ''}`} onSelect={() => choose(i)} className={item}>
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
        </Command.List>
        <div className="flex items-center gap-1.5 border-t border-line-soft bg-panel px-4 py-2 text-xs text-subtle">
          <CornerDownLeft className="size-3.5" aria-hidden /> to open · {shortcut('esc')} to close
        </div>
      </Command>
    </div>
  )
}
