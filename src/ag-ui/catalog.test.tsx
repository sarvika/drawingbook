import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { ToolCallView } from './AgentChat'
import { askForm, defaultCatalog, showActions, showComparison, showList, suggestReplies, type CatalogEntry } from './catalog'

const call = (entry: CatalogEntry, args: unknown, result?: unknown) => ({
  kind: 'tool' as const,
  id: `call-${entry.name}`,
  name: entry.name,
  args: JSON.stringify(args),
  status: 'done' as const,
  result: result === undefined ? undefined : JSON.stringify(result),
})

describe('catalog', () => {
  it.each(defaultCatalog.map((e) => [e.name, e] as const))('draws the example of %s', (_, entry) => {
    const { container } = render(<ToolCallView item={call(entry, entry.example)} catalog={defaultCatalog} respond={() => {}} />)
    expect(container.textContent).not.toContain('Could not show this')
    expect(container.firstChild).not.toBeNull()
  })

  it('computes and colors the change in show_comparison', () => {
    render(<ToolCallView item={call(showComparison, { before: 'Oct', after: 'Nov', lowerIsBetter: true, rows: [{ label: 'Refunds', before: 1000, after: 800 }, { label: 'New', before: 0, after: 5 }] })} catalog={defaultCatalog} respond={() => {}} />)
    const fall = screen.getByText('-20%')
    expect(fall.className).toContain('text-ok')
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('links only to app paths and https addresses', () => {
    render(<ToolCallView item={call(showList, { items: [{ title: 'Safe', url: '/orders/1' }, { title: 'Unsafe', url: 'javascript:alert(1)' }, { title: 'Other host', url: '//example.com' }] })} catalog={defaultCatalog} respond={() => {}} />)
    expect(screen.getByRole('link', { name: 'Safe' })).toHaveAttribute('href', '/orders/1')
    expect(screen.queryByRole('link', { name: 'Unsafe' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Other host' })).toBeNull()
  })

  it('opens https actions in a new tab', () => {
    render(<ToolCallView item={call(showActions, { actions: [{ label: 'Docs', url: 'https://example.com' }, { label: 'Bad', url: 'http://example.com' }] })} catalog={defaultCatalog} respond={() => {}} />)
    expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute('target', '_blank')
    expect(screen.queryByRole('link', { name: 'Bad' })).toBeNull()
  })

  it('sends a suggested reply as the person, and hides the suggestions once they write', () => {
    const send = vi.fn()
    const item = call(suggestReplies, { replies: ['Show unpaid orders', 'Compare months'] })
    const { rerender } = render(<ToolCallView item={item} catalog={defaultCatalog} respond={() => {}} send={send} />)
    fireEvent.click(screen.getByRole('button', { name: 'Compare months' }))
    expect(send).toHaveBeenCalledWith('Compare months')
    rerender(<ToolCallView item={item} catalog={defaultCatalog} respond={() => {}} send={send} stale />)
    expect(screen.queryByRole('button', { name: 'Compare months' })).toBeNull()
  })

  it('checks the required fields of a form, then sends the values', () => {
    const respond = vi.fn()
    const args = { title: 'New task', submitLabel: 'Create', fields: [{ name: 'title', label: 'Title', required: true }, { name: 'count', label: 'Count', type: 'number', value: 3 }] }
    render(<ToolCallView item={call(askForm, args)} catalog={defaultCatalog} respond={respond} />)
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter title')
    expect(respond).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('textbox', { name: /^Title/ }), { target: { value: 'Call Initech' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    expect(respond).toHaveBeenCalledWith('call-ask_form', { values: { title: 'Call Initech', count: 3 } })
  })

  it('shows a sent form as its values', () => {
    const args = { title: 'New task', fields: [{ name: 'title', label: 'Title' }] }
    render(<ToolCallView item={call(askForm, args, { values: { title: 'Call Initech' } })} catalog={defaultCatalog} respond={() => {}} />)
    expect(screen.queryByRole('textbox')).toBeNull()
    const card = screen.getByText('Call Initech').closest('dl') ?? document.body
    expect(within(card as HTMLElement).getByText('Title')).toBeInTheDocument()
  })
})
