import { useRef, type HTMLAttributes, type ReactNode, type RefObject } from 'react'
import { useHeightVar, useSideScroll } from '../lib/useSideScroll'
import SideScrollBar from './SideScrollBar'

/**
 * The area of a table on a page that scrolls: the page is the only scroll area, and the table scrolls
 * sideways in this area when it is wider (see useSideScroll). The table's headings stick to the top of the window
 * (`top-[var(--header-h,0px)]`), its totals above the sticky bottom (`bottom-[var(--table-foot,0px)]`), and a column
 * that stays at the left uses `PINNED`. The bottom, with the sideways scrollbar and `footer` (a "Showing 50 of 120"
 * line), sticks to the bottom of the window.
 */
export default function SideScrollArea({ children, footer, contentRef, contentProps, className }: {
  children: ReactNode
  footer?: ReactNode
  /** Also given the element that holds the table, for a row highlight inside it. */
  contentRef?: RefObject<HTMLDivElement | null>
  contentProps?: HTMLAttributes<HTMLDivElement>
  className?: string
}) {
  const side = useSideScroll()
  const box = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  useHeightVar(box, foot, '--table-foot')
  return (
    <div ref={box} className={className}>
      <div className="relative">
        <div ref={side.viewport} className="overflow-x-clip">
          <div
            {...contentProps}
            // A cell can draw an edge while the table has moved: group-data-[scrolled]/side:...
            className={contentProps?.className ? `group/side ${contentProps.className}` : 'group/side'}
            data-scrolled={side.x > 0 || undefined}
            ref={(el) => {
              side.content.current = el
              if (contentRef) contentRef.current = el
            }}
            style={{ ...contentProps?.style, ...side.style }}
          >
            {children}
          </div>
        </div>
      </div>
      <div ref={foot} className="sticky bottom-0 z-30 bg-surface">
        <SideScrollBar scroll={side} />
        {footer}
      </div>
    </div>
  )
}
