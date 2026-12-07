import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import Breadcrumbs from './Breadcrumbs'

describe('Breadcrumbs', () => {
  it('links the parents and marks the current page', () => {
    renderWithProviders(<Breadcrumbs items={[{ label: 'Team', to: '/team' }, { label: 'Review', to: '/team/review' }, { label: 'Ada Lovelace' }]} />)

    const trail = screen.getByRole('list')
    expect(within(trail).getByRole('link', { name: 'Team' })).toHaveAttribute('href', '/team')
    expect(within(trail).getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/team/review')
    expect(within(trail).getByText('Ada Lovelace')).toHaveAttribute('aria-current', 'page')
  })

  it('leads the back button to the nearest parent', async () => {
    const { navigate } = renderWithProviders(
      <Breadcrumbs items={[{ label: 'Team', to: '/team' }, { label: 'Review', to: '/team/review' }, { label: 'Ada Lovelace' }]} />,
    )

    const back = screen.getByRole('link', { name: 'Back to Review' })
    expect(back).toHaveAttribute('href', '/team/review')

    await act(async () => fireEvent.click(back))
    expect(navigate).toHaveBeenCalledWith('/team/review')
  })

  it('makes a crumb that acts a button, also for the way back', () => {
    const onSelect = vi.fn()
    renderWithProviders(<Breadcrumbs items={[{ label: 'Projects', to: '/projects' }, { label: 'All people', onSelect }, { label: 'Ada Lovelace' }]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Back to All people' }))
    fireEvent.click(screen.getByRole('button', { name: 'All people' }))

    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('link', { name: /^Back to/ })).not.toBeInTheDocument()
  })

  it('shows no back button without a parent', () => {
    renderWithProviders(<Breadcrumbs items={[{ label: 'Dashboard' }]} />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Dashboard')
  })
})
