import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from './Markdown'

describe('Markdown', () => {
  it('renders headings, emphasis, inline code and lists', () => {
    render(<Markdown>{'# Orders\n\nThe **total** is *up* by `12%`.\n\n- North\n- South\n\n1. First\n2. Second'}</Markdown>)
    expect(screen.getByRole('heading', { level: 2, name: 'Orders' })).toBeInTheDocument()
    expect(screen.getByText('total').tagName).toBe('STRONG')
    expect(screen.getByText('up').tagName).toBe('EM')
    expect(screen.getByText('12%').tagName).toBe('CODE')
    const lists = screen.getAllByRole('list')
    expect(within(lists[0]!).getAllByRole('listitem')).toHaveLength(2)
    expect(lists[1]!.tagName).toBe('OL')
  })

  it('renders a table with its alignment', () => {
    render(<Markdown>{'| Region | Revenue |\n|---|---:|\n| North | $12k |\n| South | $9k |'}</Markdown>)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Region', 'Revenue'])
    expect(within(table).getByText('$12k')).toHaveClass('text-right')
  })

  it('keeps a fenced block as code and passes it to highlight', () => {
    render(<Markdown highlight={(code, lang) => <span data-testid="hl">{`${lang}:${code}`}</span>}>{'```ts\nconst a = 1\n```'}</Markdown>)
    expect(screen.getByTestId('hl')).toHaveTextContent('ts:const a = 1')
  })

  it('shows raw HTML as text and does not link unsafe addresses', () => {
    const { container } = render(<Markdown>{'<b>bold</b> [run](javascript:alert(1)) [docs](https://example.com/a)'}</Markdown>)
    expect(container.querySelector('b')).toBeNull()
    expect(screen.getByText(/<b>bold<\/b>/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'run' })).toBeNull()
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('target', '_blank')
  })

  it('renders input cut off part way', () => {
    const partial = ['**bol', '```js\nconst', '| A | B |', '- one\n- t', 'Text with [a link](https://exa']
    for (const text of partial) {
      const { unmount } = render(<Markdown streaming>{text}</Markdown>)
      unmount()
    }
    const { container } = render(<Markdown streaming>{'```js\nconst x'}</Markdown>)
    expect(container.querySelector('pre')).toHaveTextContent('const x')
  })

  it('shows fenced code in a code block that highlights its language', () => {
    const { container } = render(<Markdown>{'```json\n{ "id": 1042 }\n```'}</Markdown>)
    const pre = container.querySelector('pre')!
    expect(pre.closest('figure')).toHaveClass('code-block')
    expect(pre).toHaveAttribute('data-language', 'json')
    expect(pre.textContent).toBe('{ "id": 1042 }')
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument()
  })

  it('shows a caret while streaming and marks the text busy', () => {
    const { container } = render(<Markdown streaming>Hello</Markdown>)
    expect(container.querySelector('.md-caret')).not.toBeNull()
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true')
  })

  it('renders task boxes and nested lists', () => {
    render(<Markdown>{'- [x] Export\n- [ ] Send\n  - to the team'}</Markdown>)
    expect(screen.getByRole('checkbox', { name: 'Done' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Not done' })).not.toBeChecked()
    expect(screen.getByText('to the team').closest('ul')?.parentElement?.closest('ul')).not.toBeNull()
  })
})
