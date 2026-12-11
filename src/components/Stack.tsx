import { Children, isValidElement, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode, type Ref } from 'react'

/** The space between the children of a `Stack`, in steps of 4px: `2` is 8px, `6` is 24px. */
export type StackGap = 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8

/** Where the children sit across the stack: across a row, top to bottom; across a column, left to right. */
export type StackAlign = 'start' | 'center' | 'end' | 'baseline' | 'stretch'

/** How the children share the length of the stack. `between` pushes the first and last to the ends. */
export type StackJustify = 'start' | 'center' | 'end' | 'between'

/** A readable width limit: 320, 384, 448, 512, 576, 672 and 768px. */
export type StackMaxWidth = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl'

/** A length: a number is pixels, a string is any CSS length such as `36rem` or `50%`. */
export type Length = number | string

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
  /** Takes the free space of the stack or flex row around it, and lets its content shrink below its own size. */
  grow?: boolean
  /** Space inside the edge, on the same scale as `gap`. */
  padding?: StackGap
  /** Space at the left and right, in place of `padding` there. */
  paddingX?: StackGap
  /** Space at the top and bottom, in place of `padding` there. */
  paddingY?: StackGap
  /** A fixed width. It never grows past the space it is in. */
  width?: Length
  /** The widest it gets: a step of the scale or a length. It still shrinks in a narrow space. */
  maxWidth?: StackMaxWidth | Length
  /** A fixed height, for a frame whose content scrolls inside it, such as a conversation or a feed. */
  height?: Length
  /** The least height, for a drop area or a panel that holds little. */
  minHeight?: Length
  /** Scrolls the content up and down when it is taller than the stack, such as a list in a side column. */
  scroll?: boolean
  /** The element to render. Default `div`. */
  as?: ElementType
  ref?: Ref<HTMLElement>
  children?: ReactNode
}

const GAPS: Record<StackGap, string> = {
  0: 'gap-0',
  0.5: 'gap-0.5',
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

const PADDINGS: Record<StackGap, string> = {
  0: 'p-0',
  0.5: 'p-0.5',
  1: 'p-1',
  1.5: 'p-1.5',
  2: 'p-2',
  3: 'p-3',
  4: 'p-4',
  5: 'p-5',
  6: 'p-6',
  8: 'p-8',
}

const PADDINGS_X: Record<StackGap, string> = { 0: 'px-0', 0.5: 'px-0.5', 1: 'px-1', 1.5: 'px-1.5', 2: 'px-2', 3: 'px-3', 4: 'px-4', 5: 'px-5', 6: 'px-6', 8: 'px-8' }
const PADDINGS_Y: Record<StackGap, string> = { 0: 'py-0', 0.5: 'py-0.5', 1: 'py-1', 1.5: 'py-1.5', 2: 'py-2', 3: 'py-3', 4: 'py-4', 5: 'py-5', 6: 'py-6', 8: 'py-8' }

const MAX_WIDTHS: Record<StackMaxWidth, string> = {
  xs: 'max-w-xs',
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
}

const length = (v: Length | undefined) => (typeof v === 'number' ? `${v}px` : v)

/** The box props a `Stack` and a `Surface` share, as a class and a style. */
export function boxLayout({ padding, paddingX, paddingY, width, maxWidth, height, minHeight, scroll }: Pick<StackProps, 'padding' | 'paddingX' | 'paddingY' | 'width' | 'maxWidth' | 'height' | 'minHeight' | 'scroll'>): { className: string; style: CSSProperties | undefined } {
  const named = typeof maxWidth === 'string' && maxWidth in MAX_WIDTHS ? MAX_WIDTHS[maxWidth as StackMaxWidth] : undefined
  const style: CSSProperties = {}
  if (width !== undefined) { style.width = length(width); style.maxWidth = '100%' }
  if (maxWidth !== undefined && !named) style.maxWidth = length(maxWidth)
  if (height !== undefined) style.height = length(height)
  if (minHeight !== undefined) style.minHeight = length(minHeight)
  return {
    className: [padding !== undefined && PADDINGS[padding], paddingX !== undefined && PADDINGS_X[paddingX], paddingY !== undefined && PADDINGS_Y[paddingY], named, (width !== undefined || height !== undefined) && 'flex-none', scroll && 'min-h-0 overflow-y-auto overscroll-contain'].filter(Boolean).join(' '),
    style: Object.keys(style).length ? style : undefined,
  }
}

const JUSTIFIES: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
}

/** The flex classes of a `Stack`, for parts built on one. */
export function stackClass({ direction = 'column', gap, align, justify = 'start', wrap = false, grow = false }: Pick<StackProps, 'direction' | 'gap' | 'align' | 'justify' | 'wrap' | 'grow'>): string {
  const row = direction === 'row'
  return [
    'flex',
    row ? 'flex-row' : 'flex-col',
    GAPS[gap ?? (row ? 2 : 3)],
    ALIGNS[align ?? (row ? 'center' : 'stretch')],
    JUSTIFIES[justify],
    wrap && 'flex-wrap',
    grow && 'min-h-0 min-w-0 flex-1',
  ].filter(Boolean).join(' ')
}

/**
 * Children in a column or a row, a fixed gap apart, for the inside of a card, a form or a toolbar. The gap comes from
 * the spacing scale, so stacks across an app are spaced alike. `divider` draws a rule between the children.
 * `padding`, `width`, `maxWidth` and `height` size the box itself. A page's own layout uses `Grid` instead.
 */
export function Stack({ direction = 'column', gap, align, justify = 'start', wrap = false, divider = false, grow = false, padding, paddingX, paddingY, width, maxWidth, height, minHeight, scroll, as: Tag = 'div', children, ...rest }: StackProps) {
  const box = boxLayout({ padding, paddingX, paddingY, width, maxWidth, height, minHeight, scroll })
  const className = [stackClass({ direction, gap, align, justify, wrap, grow }), box.className].filter(Boolean).join(' ')
  return <Tag {...rest} className={className} style={box.style}>{divider ? withRules(children, Tag, direction === 'row') : children}</Tag>
}

/** The children with a `line` rule between each two. In a list the rules are list items too, so the list holds only items. */
export function withRules(children: ReactNode, Tag: ElementType, row: boolean): ReactNode {
  const Rule = Tag === 'ul' || Tag === 'ol' ? 'li' : 'span'
  return Children.toArray(children).map((child, i) => [
    i > 0 && <Rule key={`rule-${i}`} aria-hidden className={row ? 'w-px flex-none self-stretch bg-line' : 'h-px flex-none self-stretch bg-line'} />,
    isValidElement(child) ? child : <span key={`item-${i}`}>{child}</span>,
  ])
}
