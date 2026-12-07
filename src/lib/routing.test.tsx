import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Link, RoutingProvider, useRouting, type LinkProps } from './routing'

describe('Link', () => {
  it('is a plain anchor without a RoutingProvider', () => {
    render(<Link to="/reports" className="x">Reports</Link>)
    const link = screen.getByRole('link', { name: 'Reports' })
    expect(link).toHaveAttribute('href', '/reports')
    expect(link).toHaveClass('x')
  })

  it("uses the provider's link component and navigate function", () => {
    const navigate = vi.fn()
    function RouterLink({ to, ...props }: LinkProps) {
      return <a data-router href={`#${to}`} {...props} />
    }
    function Go() {
      const routing = useRouting()
      return <button onClick={() => routing.navigate('/calendar')}>Go</button>
    }
    render(
      <RoutingProvider link={RouterLink} navigate={navigate}>
        <Link to="/reports">Reports</Link>
        <Go />
      </RoutingProvider>,
    )

    expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '#/reports')
    fireEvent.click(screen.getByRole('button', { name: 'Go' }))
    expect(navigate).toHaveBeenCalledWith('/calendar')
  })
})
