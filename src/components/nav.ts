import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  /** The address the item opens. */
  to: string
  label: string
  /** Shown before the label. A page inside a group can do without one; the folded side menu then shows a dot. */
  icon?: LucideIcon
  /** More words the command palette matches, such as a description of the page. */
  keywords?: string
  /** Active only on the exact path (otherwise also on sub-paths). */
  end?: boolean
  /** Label in the header navigation on phones, where the full label does not fit. */
  shortLabel?: string
  /** In the header navigation, listed in the account menu instead of the header (pages used rarely). */
  account?: boolean
  /** A count shown next to the label, with what it counts for screen readers and the tooltip. */
  badge?: { count: number; label: string }
  /** Left out of the menu but still listed in the command palette. */
  hidden?: boolean
  /** A rule of its own for when the item is the current page; it gets the current path with its query. */
  match?: (path: string) => boolean
  /** Makes the item a collapsible group of pages. */
  children?: NavItem[]
}

export interface NavSection {
  heading: string
  items: NavItem[]
}

/** The pages in a list of items: a group is replaced by its children. */
export function navPages(items: readonly NavItem[]): NavItem[] {
  return items.flatMap((item) => item.children ?? [item])
}

/** Whether a nav item is the current page; a group is current when one of its children is. `path` may carry a query. */
export function isActiveItem(item: NavItem, path: string): boolean {
  if (item.children) return item.children.some((c) => isActiveItem(c, path))
  if (item.match) return item.match(path)
  const pathname = path.split(/[?#]/)[0] ?? path
  const target = item.to.split(/[?#]/)[0] ?? item.to
  return item.end ? pathname === target : pathname === target || pathname.startsWith(`${target}/`)
}
