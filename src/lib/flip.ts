import { useLayoutEffect, useRef } from 'react'
import { MOTION } from './motion'

const REDUCED = '(prefers-reduced-motion: reduce)'

/**
 * Animates elements from where they were to where a render puts them (first, last, invert, play). Call `snapshot()`
 * right before a change that moves them; after the next render each element that moved slides from its old place to
 * its new one with a transform. An element already sliding starts again from where it is on screen. `skip` names an
 * element that must not slide, such as one that follows the pointer; `raise` one that slides above the others, such as
 * one just dropped. Nothing moves under reduced motion.
 */
export function useFlip(els: { current: Map<string, HTMLElement> }, duration: number = MOTION.base) {
  const first = useRef<Map<string, DOMRect> | null>(null)
  const running = useRef(new Map<string, Animation>())
  const marks = useRef<{ skip?: string | null; raise?: string | null }>({})

  useLayoutEffect(() => {
    const before = first.current
    if (!before) return
    first.current = null
    for (const [id, el] of els.current) {
      const from = before.get(id)
      if (!from || id === marks.current.skip || typeof el.animate !== 'function') continue
      running.current.get(id)?.cancel()
      const to = el.getBoundingClientRect()
      const dx = from.left - to.left
      const dy = from.top - to.top
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue
      const z = id === marks.current.raise ? { zIndex: '20' } : {}
      const a = el.animate([{ transform: `translate(${dx}px, ${dy}px)`, ...z }, { transform: 'none', ...z }], { duration, easing: MOTION.easeOut })
      running.current.set(id, a)
      a.onfinish = a.oncancel = () => {
        if (running.current.get(id) === a) running.current.delete(id)
      }
    }
  })

  return {
    /** Records where every element is now, so the next render can slide the ones that move. */
    snapshot: (options: { skip?: string | null; raise?: string | null } = {}) => {
      marks.current = options
      if (typeof window === 'undefined' || window.matchMedia?.(REDUCED).matches) return
      first.current = new Map([...els.current].map(([id, el]) => [id, el.getBoundingClientRect()]))
    },
  }
}
