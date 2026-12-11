import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CodeBlock, CopyButton, Disclosure, FieldList, LinkList, ListButton } from './Details'

afterEach(() => vi.unstubAllGlobals())

describe('FieldList', () => {
  it('pairs labels with values and shows a dash for an empty one', () => {
    render(<FieldList items={[{ label: 'Customer', value: 'Northwind' }, { label: 'Notes', value: '' }]} />)
    expect(screen.getByText('Customer').nextElementSibling).toHaveTextContent('Northwind')
    expect(screen.getByText('Notes').nextElementSibling).toHaveTextContent('—')
  })
})

describe('LinkList', () => {
  it('numbers the links and shows the host', () => {
    render(<LinkList numbered label="Sources" items={[{ title: 'Pricing', href: 'https://www.example.com/pricing' }]} />)
    expect(screen.getByRole('list', { name: 'Sources' }).tagName).toBe('OL')
    expect(screen.getByText('example.com')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Pricing/ })).toHaveAttribute('target', '_blank')
  })
})

describe('Disclosure', () => {
  it('toggles its content', () => {
    render(<Disclosure label="Details">Raw data</Disclosure>)
    const button = screen.getByRole('button', { name: 'Details' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('CopyButton', () => {
  it('copies the value and shows a check', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    render(<CopyButton value="ORD-1042" label="Copy order number" showLabel />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /Copy order number/ })))
    expect(writeText).toHaveBeenCalledWith('ORD-1042')
    expect(screen.getByRole('button', { name: /Copied/ })).toBeInTheDocument()
  })
})

describe('CodeBlock', () => {
  it('shows the text as written, with a name', () => {
    render(<CodeBlock label="Response">{'{\n  "id": 1042\n}'}</CodeBlock>)
    const pre = screen.getByLabelText('Response')
    expect(pre.tagName).toBe('PRE')
    expect(pre.textContent).toBe('{\n  "id": 1042\n}')
  })
})

describe('ListButton', () => {
  it('marks the current row and calls onClick', () => {
    const onClick = vi.fn()
    render(<><ListButton current detail="Now">Top orders</ListButton><ListButton onClick={onClick} detail="Mon">Revenue</ListButton></>)
    expect(screen.getByRole('button', { name: /Top orders/ }).getAttribute('aria-current')).toBe('true')
    const other = screen.getByRole('button', { name: /Revenue/ })
    expect(other.getAttribute('aria-current')).toBeNull()
    fireEvent.click(other)
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.getByText('Mon')).toBeTruthy()
  })
})

