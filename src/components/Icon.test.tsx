import { render, screen } from '@testing-library/react'
import { Package } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { Icon, IconMark } from './Icon'

describe('Icon', () => {
  it('is 16px and hidden from screen readers by default', () => {
    const { container } = render(<Icon icon={Package} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('class')).toContain('size-4')
    expect(svg.getAttribute('aria-hidden')).toBe('true')
  })

  it('takes a size, a tone and a name', () => {
    render(<Icon icon={Package} size="sm" tone="subtle" label="Shipped" />)
    const svg = screen.getByRole('img', { name: 'Shipped' })
    expect(svg.getAttribute('class')).toContain('size-3.5')
    expect(svg.getAttribute('class')).toContain('text-subtle')
  })
})

describe('IconMark', () => {
  it('is a 28px soft accent circle by default', () => {
    const { container } = render(<IconMark icon={Package} />)
    const mark = container.firstElementChild!
    for (const cls of ['size-7', 'rounded-full', 'bg-accent-soft', 'text-accent-ink']) expect(mark.className).toContain(cls)
    expect(mark.querySelector('svg')!.getAttribute('class')).toContain('size-3.5')
  })

  it('takes a solid square form for a brand', () => {
    const { container } = render(<IconMark icon={Package} size={32} variant="solid" shape="square" />)
    const mark = container.firstElementChild!
    for (const cls of ['size-8', 'rounded-control', 'bg-accent', 'text-on-primary']) expect(mark.className).toContain(cls)
    expect(mark.querySelector('svg')!.getAttribute('class')).toContain('size-4')
  })
})
