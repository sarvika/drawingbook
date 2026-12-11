import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../test/render'
import FramelessShell from './FramelessShell'

describe('FramelessShell', () => {
  it('shows the page with no navigation, centered at the form width', () => {
    renderWithProviders(
      <FramelessShell>
        <p>Sign in</p>
      </FramelessShell>,
    )
    expect(screen.getByText('Sign in').parentElement).toHaveClass('max-w-[400px]', 'mx-auto', 'my-auto')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })

  it('shows the brand, the actions and the footer around the page', () => {
    renderWithProviders(
      <FramelessShell brand={{ name: 'Acme' }} actions={<button type="button">Sign up</button>} footer={<span>Terms</span>} width="narrow" align="top">
        <p>Page</p>
      </FramelessShell>,
    )
    expect(screen.getByRole('link', { name: 'Acme home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('button', { name: 'Sign up' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Terms')
    const box = screen.getByText('Page').parentElement
    expect(box).toHaveClass('max-w-[960px]')
    expect(box).not.toHaveClass('my-auto')
  })

  it('sets the background on <html> and removes it on unmount', () => {
    const { unmount } = renderWithProviders(
      <FramelessShell background="dots">
        <p>Page</p>
      </FramelessShell>,
    )
    expect(document.documentElement.dataset.background).toBe('dots')
    unmount()
    expect(document.documentElement.dataset.background).toBeUndefined()
  })
})
