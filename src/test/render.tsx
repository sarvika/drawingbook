// Rendering for component tests: inside a RoutingProvider whose links and navigation call a mock, so a test can check
// where a click leads without a router.
import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { vi, type Mock } from 'vitest'
import { RoutingProvider, type LinkProps } from '../lib/routing'

export function renderWithProviders(ui: ReactElement): RenderResult & { navigate: Mock<(to: string) => void> } {
  const navigate = vi.fn<(to: string) => void>()
  function TestLink({ to, onClick, ...props }: LinkProps) {
    return (
      <a
        href={to}
        {...props}
        onClick={(e) => {
          onClick?.(e)
          e.preventDefault()
          navigate(to)
        }}
      />
    )
  }
  const result = render(<RoutingProvider link={TestLink} navigate={navigate}>{ui}</RoutingProvider>)
  return { ...result, navigate }
}
