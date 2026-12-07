import { useEffect, type RefObject } from 'react'

const targets = new Set<HTMLElement>()

const SKIP = 'aside, [role="dialog"], [role="menu"], [role="listbox"]'

function canScroll(el: Element, dy: number) {
  const { overflowY } = getComputedStyle(el)
  if (overflowY !== 'auto' && overflowY !== 'scroll') return false
  return dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0
}

function pageCanScroll(dy: number) {
  const doc = document.documentElement
  return dy > 0 ? window.scrollY + window.innerHeight < doc.scrollHeight - 1 : window.scrollY > 0
}

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || targets.size !== 1 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
  const [el] = targets
  const t = e.target instanceof Element ? e.target : null
  if (!el || !t || el.contains(t) || t.closest(SKIP)) return
  for (let n: Element | null = t; n; n = n.parentElement) if (canScroll(n, e.deltaY)) return
  if (pageCanScroll(e.deltaY)) return

  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1
  el.scrollBy({ top: e.deltaY * unit })
}

/**
 * Scrolls the element when the wheel turns over a part of the page that cannot scroll itself (the margins beside a
 * table that has its own scroll area). Applies only while one element on the page uses it.
 */
export function usePageWheel(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    targets.add(el)
    if (targets.size === 1) window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      targets.delete(el)
      if (targets.size === 0) window.removeEventListener('wheel', onWheel)
    }
  }, [ref])
}
