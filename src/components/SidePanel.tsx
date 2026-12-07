import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '../lib/routing'
import { ChevronDown, ChevronUp, Maximize2, X } from 'lucide-react'
import { cx } from './ui'
import { useReducedMotion } from '../lib/motion'

interface SidePanelProps {
  /** `inline` sits next to the list and leaves it usable; `sheet` covers the page from the right, for narrow screens. */
  mode: 'inline' | 'sheet'
  label: string
  /** The panel's header next to the arrows: who or what the panel is about. */
  header: ReactNode
  /** What the arrows move between, for their labels: "row", "person". */
  unit: string
  onPrev?: () => void
  onNext?: () => void
  onClose: () => void
  /** A page with all of the item: an expand icon beside the arrows opens it. */
  expandTo?: string
  /** The name of that link. */
  expandLabel?: string
  /** The buttons that act on what the panel shows. Beside the header on a wide panel, under it on a narrow one. */
  actions?: ReactNode
  footer?: ReactNode
  /** Inline only: no border, shadow or rounding, and no height of its own (it fills the space its parent gives it). */
  flush?: boolean
  children: ReactNode
}

/**
 * The details pane of a list: beside the list on a wide screen, as a sheet from the right on a narrow one.
 * The arrows move to the previous and next item of the list; Escape closes it.
 */
export default function SidePanel({ mode, label, header, unit, onPrev, onNext, onClose: closeParent, expandTo, expandLabel = 'Open the full page', actions, footer, flush = false, children }: SidePanelProps) {
  const reduced = useReducedMotion()
  const [closing, setClosing] = useState(false)
  const closingRef = useRef(false)
  // Every way of closing (Escape, the button, the backdrop) plays the exit first, then tells the parent to remove the panel
  const onClose = useCallback(() => {
    if (closingRef.current) return
    if (reduced) {
      closeParent()
      return
    }
    closingRef.current = true
    setClosing(true)
    window.setTimeout(closeParent, 180)
  }, [closeParent, reduced])
  // The header's line shows only while the content has scrolled under it
  const [scrolled, setScrolled] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const sheet = mode === 'sheet'

  // The sheet behaves as a dialog: it takes the focus, keeps Tab inside and stops the page under it from scrolling.
  // Inline, the focus stays in the list. Escape closes either, but not while the person is typing in a field of the
  // page or while another dialog (a form, a confirmation) is open over it.
  useEffect(() => {
    if (!sheet) return
    closeRef.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [sheet])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (e.key === 'Tab' && sheet) {
        const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
        return
      }
      if (e.key !== 'Escape') return
      const otherDialog = [...document.querySelectorAll('[aria-modal="true"]')].some((d) => d !== panelRef.current)
      if (otherDialog) return
      if (!sheet && t?.closest('input, textarea, select, [role="listbox"]')) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, sheet])

  const panel = (
    <aside
      ref={panelRef}
      role={sheet ? 'dialog' : 'region'}
      aria-modal={sheet || undefined}
      aria-label={label}
      className={cx(
        'flex min-w-0 flex-col bg-surface',
        sheet
          ? cx('relative h-full w-full max-w-[420px] shadow-dialog', closing ? 'slide-out-right' : 'slide-in-right')
          : cx(closing ? 'fade-out' : 'fade-in', 'overflow-hidden', flush ? 'min-h-0 flex-1' : 'sticky top-[var(--sticky-top,1rem)] max-h-[calc(100dvh-var(--sticky-top,1rem)-1rem)] rounded-control border border-line shadow-card'),
      )}
    >
      <header className={cx('@container flex-none border-b px-5 py-4 transition-colors duration-150', scrolled ? 'border-line-soft' : 'border-transparent')}>
       <div className="flex flex-wrap items-center gap-x-3 gap-y-3 @min-[46rem]:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">{header}</div>
        {actions && <div className="order-3 flex w-full flex-wrap items-center gap-2 @min-[46rem]:order-none @min-[46rem]:w-auto @min-[46rem]:flex-none">{actions}</div>}
        <span className="flex flex-none items-center">
          {expandTo && (
            <Link
              to={expandTo}
              aria-label={expandLabel}
              title={expandLabel}
              className="grid size-8 place-items-center rounded-control text-subtle hover:bg-line-soft hover:text-ink"
            >
              <Maximize2 className="size-4" aria-hidden />
            </Link>
          )}
          <IconButton label={`Previous ${unit}`} onClick={onPrev}><ChevronUp className="size-4" /></IconButton>
          <IconButton label={`Next ${unit}`} onClick={onNext}><ChevronDown className="size-4" /></IconButton>
          <span className="mx-1 h-5 w-px bg-line" aria-hidden />
          <IconButton ref={closeRef} label="Close details" onClick={onClose}><X className="size-4" /></IconButton>
        </span>
       </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 2)}>{children}</div>
      {footer && <footer className="flex flex-none items-center gap-1.5 whitespace-nowrap border-t border-line-soft bg-panel px-4 py-3">{footer}</footer>}
    </aside>
  )

  if (!sheet) return panel
  // On the body: the page's container is animated, and a fixed element inside it would be placed against it
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" aria-label="Close details" tabIndex={-1} className={cx('absolute inset-0 cursor-default bg-scrim/30', closing ? 'fade-out' : 'fade-in')} onClick={onClose} />
      {panel}
    </div>,
    document.body,
  )
}

interface IconButtonProps {
  label: string
  onClick?: () => void
  children: ReactNode
  ref?: Ref<HTMLButtonElement>
}

/** Small square button with an icon; disabled when it has nothing to do. */
function IconButton({ label, onClick, children, ref }: IconButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      disabled={!onClick}
      onClick={onClick}
      className="grid size-8 cursor-pointer place-items-center rounded-control text-subtle hover:bg-line-soft hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}
