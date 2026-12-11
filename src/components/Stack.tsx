import { Children, isValidElement, type ElementType, type HTMLAttributes, type ReactNode } from 'react'

/** The space between the children of a `Stack`, in steps of 4px: `2` is 8px, `6` is 24px. */
export type StackGap = 0 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8

/** Where the children sit across the stack: across a row, top to bottom; across a column, left to right. */
export type StackAlign = 'start' | 'center' | 'end' | 'baseline' | 'stretch'

/** How the children share the length of the stack. `between` pushes the first and last to the ends. */
export type StackJustify = 'start' | 'center' | 'end' | 'between'

export interface StackProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style'> {
  /** `column` places the children top to bottom, `row` side by side. Default `column`. */
  direction?: 'column' | 'row'
  /** Space between the children. Default 3 (12px) in a column and 2 (8px) in a row. */
  gap?: StackGap
  /** Placement across the stack. Default `stretch` in a column and `center` in a row. */
  align?: StackAlign
  /** Placement along the stack. Default `start`. */
  justify?: StackJustify
  /** Lets the children of a row move to the next line when they do not fit. */
  wrap?: boolean
  /** Draws a `line` rule between the children, in the middle of the gap. */
  divider?: boolean
  /** Takes the free space of the stack or flex row around it, and lets its content shrink below its own width. */
  grow?: boolean
  /** The element to render. Default `div`. */
  as?: ElementType
  children?: ReactNode
}

const GAPS: Record<StackGap, string> = {
  0: 'gap-0',
  1: 'gap-1',
  1.5: 'gap-1.5',
  2: 'gap-2',
  3: 'gap-3',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  8: 'gap-8',
}

const ALIGNS: Record<StackAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  baseline: 'items-baseline',
  stretch: 'items-stretch',
}

const JUSTIFIES: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
}

/**
 * Children in a column or a row, a fixed gap apart, for the inside of a card, a form or a toolbar. The gap comes from
 * the spacing scale, so stacks across an app are spaced alike. `divider` draws a rule between the children. A page's
 * own layout uses `Grid` instead.
 */
export function Stack({ direction = 'column', gap, align, justify = 'start', wrap = false, divider = false, grow = false, as: Tag = 'div', children, ...rest }: StackProps) {
  const row = direction === 'row'
  const className = [
    'flex',
    row ? 'flex-row' : 'flex-col',
    GAPS[gap ?? (row ? 2 : 3)],
    ALIGNS[align ?? (row ? 'center' : 'stretch')],
    JUSTIFIES[justify],
    wrap && 'flex-wrap',
    grow && 'min-w-0 flex-1',
  ].filter(Boolean).join(' ')
  if (!divider) return <Tag {...rest} className={className}>{children}</Tag>
  // In a list the rules are list items too, so the list holds only items.
  const Rule = Tag === 'ul' || Tag === 'ol' ? 'li' : 'span'
  const items = Children.toArray(children)
  return (
    <Tag {...rest} className={className}>
      {items.map((child, i) => [
        i > 0 && <Rule key={`rule-${i}`} aria-hidden className={row ? 'w-px flex-none self-stretch bg-line' : 'h-px flex-none self-stretch bg-line'} />,
        isValidElement(child) ? child : <span key={`item-${i}`}>{child}</span>,
      ])}
    </Tag>
  )
}
