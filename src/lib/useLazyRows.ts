import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Lazy loading of a long list that is already in memory: show `step` rows, and `step` more each time the end (the element
 * given as `sentinel`) comes near the bottom of the screen, 300px early. `resetKey` changes when the list is another one
 * (a search, a filter, a sort): it starts again from the first `step`. `ensure(n)` makes sure at least `n` rows are shown
 * (a person picked with a key who is further down). The footer (LazyFooter) has the same action as a button for the
 * keyboard.
 */
export function useLazyRows(total: number, step = 50, resetKey = '') {
  const [count, setCount] = useState(step)
  useEffect(() => setCount(step), [resetKey, step])
  const hasMore = total > count
  const more = useCallback(() => setCount((c) => c + step), [step])
  const ensure = useCallback((n: number) => setCount((c) => (n > c ? n : c)), [])

  const observer = useRef<IntersectionObserver | null>(null)
  const sentinel = useCallback(
    (el: HTMLElement | null) => {
      observer.current?.disconnect()
      observer.current = null
      if (!el || !hasMore) return
      const io = new IntersectionObserver(
        (e) => {
          if (e[0]?.isIntersecting) more()
        },
        { rootMargin: '300px' },
      )
      io.observe(el)
      observer.current = io
    },
    [hasMore, more, count],
  )
  useEffect(() => () => observer.current?.disconnect(), [])
  return { count: Math.min(count, total), more, ensure, hasMore, sentinel }
}
