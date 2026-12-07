import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary'

function Boom(): never {
  throw new TypeError('x is undefined')
}

describe('ErrorBoundary', () => {
  it('shows its children while nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>The page</p>
      </ErrorBoundary>,
    )

    expect(screen.getByText('The page')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('replaces a page that fails to render with the error screen', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )

    const heading = screen.getByRole('heading', { level: 1, name: 'Something went wrong' })
    expect(heading).toHaveFocus()
    expect(screen.getByText(/Your data is safe/)).toBeInTheDocument()
    expect(screen.getByText(/^Error \w+ · TypeError: x is undefined$/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute('href', '/')
    expect(log).toHaveBeenCalledWith('Page error', expect.any(TypeError), expect.any(String))
  })

  it('reloads the page from its button', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )
    screen.getByRole('button', { name: 'Reload the page' }).click()

    expect(reload).toHaveBeenCalledOnce()
  })
})
