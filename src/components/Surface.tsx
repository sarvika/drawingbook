import { boxLayout, stackClass, withRules, type StackProps } from './Stack'

/** The fill of a `Surface`. Tinted fills also set the text color that reads on them. */
export type SurfaceTone = 'surface' | 'panel' | 'canvas' | 'tonal' | 'sunken' | 'accent' | 'ok' | 'warn' | 'bad'

/** The shadow of a `Surface`: none, a card on the page, a menu above it or a dialog above everything. */
export type SurfaceElevation = 'none' | 'card' | 'menu' | 'dialog'

/** The corner of a `Surface`, from the corner tokens: 6px chips, 8px items, 10px controls and 14px cards. */
export type SurfaceRadius = 'none' | 'chip' | 'item' | 'control' | 'float'

export interface SurfaceProps extends StackProps {
  /** Default `surface`, the white of cards. */
  tone?: SurfaceTone
  /** Default `card`. */
  elevation?: SurfaceElevation
  /** Default `float`, the corner of cards. */
  radius?: SurfaceRadius
  /** Draws a `line` edge, for a flat surface inside a card or a panel. */
  outline?: boolean
  /** Clips the content to the corners. Default true. */
  clip?: boolean
}

const TONES: Record<SurfaceTone, string> = {
  surface: 'bg-surface',
  panel: 'bg-panel',
  canvas: 'bg-canvas',
  tonal: 'bg-tonal text-ink-2',
  sunken: 'bg-line-soft',
  accent: 'bg-accent-soft text-accent-ink',
  ok: 'bg-ok-soft text-ink-2',
  warn: 'bg-warn-soft text-ink-2',
  bad: 'bg-bad-soft text-ink-2',
}

const OUTLINES: Record<SurfaceTone, string> = {
  surface: 'ring-1 ring-line',
  panel: 'ring-1 ring-line',
  canvas: 'ring-1 ring-line',
  tonal: 'ring-1 ring-line',
  sunken: 'ring-1 ring-line',
  accent: 'ring-1 ring-accent/20',
  ok: 'ring-1 ring-ok-line',
  warn: 'ring-1 ring-warn-line',
  bad: 'ring-1 ring-bad-line',
}

const ELEVATIONS: Record<SurfaceElevation, string> = { none: '', card: 'shadow-card', menu: 'shadow-menu', dialog: 'shadow-dialog' }

const RADII: Record<SurfaceRadius, string> = { none: '', chip: 'rounded-chip', item: 'rounded-item', control: 'rounded-control', float: 'rounded-float' }

/**
 * A box with a fill, a corner and a shadow from the tokens, that lays out its children like a `Stack`, with no gap and
 * its children stretched across it by default, so the sections of a frame fill it. Use it for a frame that holds a part filling its height (a conversation, a feed, a list with a details pane),
 * a menu or a tinted area; `divider` draws rules between its sections. A titled panel with a header and a footer is a `Card`.
 */
export function Surface({ tone = 'surface', elevation = 'card', radius = 'float', outline = false, clip = true, direction, gap, align, justify, wrap, divider = false, grow, padding, paddingX, paddingY, width, maxWidth, height, minHeight, scroll, as: Tag = 'div', children, ...rest }: SurfaceProps) {
  const box = boxLayout({ padding, paddingX, paddingY, width, maxWidth, height, minHeight, scroll })
  const className = [
    stackClass({ direction, gap: gap ?? 0, align: align ?? 'stretch', justify, wrap, grow }),
    box.className,
    TONES[tone],
    ELEVATIONS[elevation],
    RADII[radius],
    outline && OUTLINES[tone],
    clip && 'overflow-clip',
  ].filter(Boolean).join(' ')
  return <Tag {...rest} className={className} style={box.style}>{divider ? withRules(children, Tag, direction === 'row') : children}</Tag>
}
