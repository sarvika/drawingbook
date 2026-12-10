import { useRef, useState } from 'react'
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFlip } from './flip'

/** Rows laid out 40px apart in their order; jsdom has no layout, so the rect comes from the row's index. */
function List({ onReady }: { onReady: (api: { move: () => void; flip: ReturnType<typeof useFlip> }) => void }) {
  const [ids, setIds] = useState(['a', 'b', 'c'])
  const els = useRef(new Map<string, HTMLElement>())
  const flip = useFlip(els)
  onReady({ flip, move: () => setIds(['c', 'a', 'b']) })
  return (
    <ul>
      {ids.map((id, i) => (
        <li
          key={id}
          data-top={i * 40}
          ref={(el) => {
            if (el) els.current.set(id, el)
            else els.current.delete(id)
          }}
        >
          {id}
        </li>
      ))}
    </ul>
  )
}

describe('useFlip', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete (HTMLElement.prototype as Partial<HTMLElement>).animate
  })

  function setup() {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { left: 0, top: Number(this.dataset.top ?? 0) } as DOMRect
    })
    const animate = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation)
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate']
    let api!: { move: () => void; flip: ReturnType<typeof useFlip> }
    render(<List onReady={(a) => (api = a)} />)
    return { api, animate }
  }

  it('slides each moved element from its old place to its new one', () => {
    const { api, animate } = setup()
    act(() => {
      api.flip.snapshot({ raise: 'c' })
      api.move()
    })
    const calls = animate.mock.calls as unknown as [Keyframe[]][]
    const frames = calls.map(([k]) => k[0])
    expect(frames).toContainEqual({ transform: 'translate(0px, 80px)', zIndex: '20' })
    expect(frames).toContainEqual({ transform: 'translate(0px, -40px)' })
    expect(animate).toHaveBeenCalledTimes(3)
  })

  it('leaves out a skipped element', () => {
    const { api, animate } = setup()
    act(() => {
      api.flip.snapshot({ skip: 'c' })
      api.move()
    })
    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('does nothing without a snapshot', () => {
    const { api, animate } = setup()
    act(() => api.move())
    expect(animate).not.toHaveBeenCalled()
  })

  it('moves nothing under reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ matches: q.includes('reduce') }) as MediaQueryList)
    const { api, animate } = setup()
    act(() => {
      api.flip.snapshot()
      api.move()
    })
    expect(animate).not.toHaveBeenCalled()
  })
})
