import type { SideScroll } from '../lib/useSideScroll'

/**
 * The scrollbar of a table that scrolls sideways ({@link useSideScroll}), for the sticky bottom of the table. Hidden
 * while the table fits.
 */
export default function SideScrollBar({ scroll }: { scroll: SideScroll }) {
  return (
    <div
      ref={scroll.bar}
      aria-hidden
      tabIndex={-1}
      hidden={!scroll.wide}
      data-testid="side-scrollbar"
      onScroll={(e) => scroll.onBar(e.currentTarget.scrollLeft)}
      className="overflow-x-auto overflow-y-hidden"
    >
      <div className="h-px" style={{ width: scroll.full }} />
    </div>
  )
}
