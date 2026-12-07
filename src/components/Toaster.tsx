import type { CSSProperties } from 'react'
import { Toaster as Sonner } from 'sonner'
import { AlertTriangle, CircleCheck, CircleX, Info } from 'lucide-react'
import { useTheme } from '../lib/theme'

/** The host of the toasts (`toast` from this package): it follows the theme, so its close button and variants match. */
export default function Toaster() {
  const { theme } = useTheme()
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      closeButton
      visibleToasts={3}
      icons={{
        success: <CircleCheck className="size-4 text-ok" aria-hidden />,
        error: <CircleX className="size-4 text-bad" aria-hidden />,
        warning: <AlertTriangle className="size-4 text-warn" aria-hidden />,
        info: <Info className="size-4 text-accent" aria-hidden />,
      }}
      style={{
        '--normal-bg': 'var(--color-toast)',
        '--normal-text': 'var(--color-ink)',
        '--normal-border': 'var(--color-toast-line)',
        '--border-radius': 'var(--radius-float)',
      } as CSSProperties}
      toastOptions={{ classNames: { toast: 'shadow-card!', title: 'font-semibold!', description: 'text-muted!' } }}
    />
  )
}
