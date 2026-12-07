import { Link } from '../lib/routing'
import { ArrowLeft, ChevronRight } from 'lucide-react'

export interface Crumb {
  label: string
  /** Where the crumb leads; the last crumb (the current page) has none. */
  to?: string
  /** For a page that is a state of the current one (a person opened in a list): the crumb acts instead of linking. */
  onSelect?: () => void
}

/**
 * The way back and the path to the current page, for a page reached from another one (a person from a team, a
 * team from the list of teams). A round back button leads to the nearest parent, so there is always a way back that
 * does not depend on the browser; the trail beside it shows the whole path. The parents are links, the current page is
 * last and not a link. Used as a PageHeader eyebrow, so every page shows its way back the same way.
 */
export default function Breadcrumbs({ items }: { items: readonly Crumb[] }) {
  const parent = [...items].reverse().find((c) => c.to || c.onSelect)
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-3">
      {parent?.to ? (
        <Link to={parent.to} className="back-btn" aria-label={`Back to ${parent.label}`} title={`Back to ${parent.label}`}>
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      ) : parent?.onSelect && (
        <button type="button" onClick={parent.onSelect} className="back-btn" aria-label={`Back to ${parent.label}`} title={`Back to ${parent.label}`}>
          <ArrowLeft className="size-4" aria-hidden />
        </button>
      )}
      <ol className="flex min-w-0 flex-wrap items-center gap-1">
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 flex-none text-faint" aria-hidden />}
            {c.to ? (
              <Link to={c.to} className="truncate text-subtle no-underline hover:text-ink">{c.label}</Link>
            ) : c.onSelect ? (
              <button type="button" onClick={c.onSelect} className="cursor-pointer truncate text-subtle hover:text-ink">{c.label}</button>
            ) : (
              <span className="truncate text-ink-2" aria-current="page">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
