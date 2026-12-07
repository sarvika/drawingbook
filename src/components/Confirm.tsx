import { usePresence } from '../lib/motion'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'
import { Button } from './ui'

/** What a confirmation asks. */
export interface ConfirmOptions {
  title: string
  message: string
  /** Label of the confirming button, for example "Delete" or "Stop sync". */
  confirmLabel: string
  /** `danger` (default) for removing or stopping something: a red button and a warning icon. */
  tone?: 'danger' | 'default'
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void
}

// One dialog at a time for the whole app, opened from anywhere through confirmDialog
let show: ((p: Pending) => void) | null = null

/** Opens the app's confirmation dialog and resolves to true when the person confirms. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (show) show({ ...options, resolve })
    else resolve(false)
  })
}

/** Runs `action` once the person confirms; does nothing when they cancel. */
export function confirmThen(options: ConfirmOptions, action: () => void): void {
  void confirmDialog(options).then((ok) => {
    if (ok) action()
  })
}

/**
 * Renders the dialog that confirmDialog opens; mounted once at the root. Escape and a click outside cancel. For a
 * destructive action the focus starts on Cancel, so a held or repeated Enter cannot delete anything; otherwise on the
 * confirm button. Tab stays inside the dialog. It sits above other dialogs, and while it is open keys do not reach the
 * page under it (Escape does not also close a dialog under it, ⌘K or Ctrl+K does not open search). Focus returns to the
 * element that opened it.
 */
export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => {
    show = (p) => {
      setPending((current) => {
        // One confirmation at a time: a newer one cancels the one still open
        if (current) current.resolve(false)
        else opener.current = document.activeElement as HTMLElement | null
        return p
      })
    }
    return () => {
      show = null
    }
  }, [])

  const dialog = useRef<HTMLDivElement>(null)
  const finish = (ok: boolean) => {
    pending?.resolve(ok)
    setPending(null)
    // Back to the opener; when the action removed it (a deleted chip), the browser keeps focus on the page
    requestAnimationFrame(() => {
      if (opener.current?.isConnected) opener.current.focus()
    })
  }

  useEffect(() => {
    if (!pending) return
    // Capture phase on window: runs before the Escape listener of a Modal underneath and stops it
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        finish(false)
        return
      }
      if (e.key === 'Tab') {
        // Keep Tab between the dialog's buttons
        const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
        const next = buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]
        if (next) {
          e.preventDefault()
          next.focus()
        }
        return
      }
      // No other key reaches the page's shortcuts (⌘K or Ctrl+K search, letter keys) while the dialog is open. The
      // browser's own handling of Enter and Space on the focused button is not a listener, so it still works.
      e.stopPropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [pending])

  const last = useRef<Pending | null>(null)
  if (pending) last.current = pending
  const presence = usePresence(!!pending)
  const shown = pending ?? last.current
  if (!presence.mounted || !shown) return null
  const danger = (shown.tone ?? 'danger') === 'danger'
  return createPortal(
    <div className="overlay-in fixed inset-0 z-[70] grid place-items-center bg-scrim/30 p-4 backdrop-blur-[2px]" data-closing={presence.closing || undefined} onMouseDown={() => finish(false)}>
      <div
        ref={dialog}
        data-closing={presence.closing || undefined}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="dialog-in w-full max-w-[420px] overflow-hidden rounded-control bg-surface shadow-dialog ring-1 ring-hairline"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex gap-3.5 px-5 pb-4 pt-5">
          {danger && (
            <span className="grid size-9 flex-none place-items-center rounded-full bg-bad-soft text-bad">
              <AlertTriangle className="size-4.5" aria-hidden />
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="confirm-title" className="text-lg font-semibold text-ink">{shown.title}</h2>
            <p id="confirm-message" className="text-sm text-ink-2">{shown.message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-line-soft bg-panel px-5 py-3">
          <Button autoFocus={danger} onClick={() => finish(false)}>Cancel</Button>
          <Button autoFocus={!danger} variant={danger ? 'danger' : 'primary'} onClick={() => finish(true)}>{shown.confirmLabel}</Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
