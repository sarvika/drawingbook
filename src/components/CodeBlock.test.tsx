import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CodeBlock } from './CodeBlock'

describe('CodeBlock', () => {
  it('shows the text as written, with a name', () => {
    render(<CodeBlock label="Response">{'{\n  "id": 1042\n}'}</CodeBlock>)
    const pre = screen.getByLabelText('Response')
    expect(pre.tagName).toBe('PRE')
    expect(pre.textContent).toBe('{\n  "id": 1042\n}')
    expect(pre).not.toHaveAttribute('data-language')
  })

  it('highlights a known language and keeps the text as written', () => {
    const code = "import { Button } from '@sarvika/drawingbook'\n<Button variant=\"primary\">Save</Button>"
    const { container } = render(<CodeBlock language="tsx">{code}</CodeBlock>)
    const pre = container.querySelector('pre')!
    expect(pre).toHaveAttribute('data-language', 'tsx')
    expect(pre.textContent).toBe(code)
    expect(pre.querySelector('.token.keyword')).toHaveTextContent('import')
    expect(pre.querySelector('.token.string')).toHaveTextContent("'@sarvika/drawingbook'")
  })

  it('shows an unknown language as plain text', () => {
    const { container } = render(<CodeBlock language="cobol">{'MOVE A TO B'}</CodeBlock>)
    expect(container.querySelector('pre')).not.toHaveAttribute('data-language')
    expect(container.querySelector('.token')).toBeNull()
  })

  it('shows a file name, numbers lines from the start line and marks lines', () => {
    const { container } = render(
      <CodeBlock fileName="orders.ts" lineNumbers startLine={10} highlightLines={[11]}>{'a\nb\nc'}</CodeBlock>,
    )
    expect(screen.getByText('orders.ts').closest('figcaption')).not.toBeNull()
    const code = container.querySelector('code')!
    expect(code.style.counterReset).toBe('line 9')
    const rows = code.children
    expect(rows).toHaveLength(3)
    expect(rows[1]).toHaveClass('code-line-marked')
    expect(rows[0]).not.toHaveClass('code-line-marked')
    // The numbers come from CSS, so the text stays the code alone
    expect(code.textContent).toBe('a\nb\nc')
  })

  it('makes the file name a link that opens in a new tab', () => {
    render(<CodeBlock fileName="orders.ts" fileHref="https://example.com/orders.ts">{'a'}</CodeBlock>)
    const link = screen.getByRole('link', { name: /orders\.ts/ })
    expect(link).toHaveAttribute('href', 'https://example.com/orders.ts')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveTextContent('(opens in a new tab)')
  })

  it('copies the code without the trailing line break, and can leave the button out', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const { rerender } = render(<CodeBlock>{'npm install\n'}</CodeBlock>)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy code' })))
    expect(writeText).toHaveBeenCalledWith('npm install')

    rerender(<CodeBlock copy={false}>{'npm install'}</CodeBlock>)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('names the copy button after the label', () => {
    render(<CodeBlock label="Request">{'{}'}</CodeBlock>)
    expect(screen.getByRole('button', { name: 'Copy request' })).toBeInTheDocument()
  })
})
