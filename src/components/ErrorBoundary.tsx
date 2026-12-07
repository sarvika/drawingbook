import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { LayoutDashboard, RotateCw, TriangleAlert } from 'lucide-react'
import { Button, ButtonAnchor, ErrorState } from './ui'

/**
 * Last line of defense: a rendering error in one page shows a message with a reload button instead of a blank
 * screen. Placed inside AppShell, which keys the page area by path, it starts fresh on each page. The error id and
 * the message are behind "Details", for whoever has to look into it.
 */
interface Props {
  children?: ReactNode
}

interface State {
  error: Error | null
  id: string
}

export default class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, id: '' }

  static getDerivedStateFromError(error: Error): State {
    return { error, id: Date.now().toString(36).slice(-6) }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page error', error, info.componentStack)
  }

  override render() {
    const { error, id } = this.state
    if (!error) return this.props.children
    return (
      <div className="mx-auto w-full max-w-2xl rounded-float bg-surface shadow-card">
        <ErrorState
          page
          icon={TriangleAlert}
          title="Something went wrong"
          details={`Error ${id} · ${error.name}: ${error.message}`}
          actions={(
            <>
              <Button variant="primary" onClick={() => window.location.reload()}><RotateCw className="size-4" aria-hidden />Reload the page</Button>
              <ButtonAnchor href="/" variant="ghost"><LayoutDashboard className="size-4" aria-hidden />Go to the dashboard</ButtonAnchor>
            </>
          )}
        >
          Your data is safe. Reloading usually fixes it; if it keeps happening, tell your admin what you were doing and give them the error id under Details.
        </ErrorState>
      </div>
    )
  }
}
