import type { ElementType, HTMLAttributes, ReactNode } from 'react'

/** The type scale: 12, 13, 14, 16, 20, 24, 32 and 44px, each with its own line height. */
export type TextSize = 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | 'display'

/** Text colors by job. Left out, the text takes the color of its parent. */
export type TextTone = 'ink' | 'ink-2' | 'muted' | 'subtle' | 'faint' | 'accent' | 'ok' | 'warn' | 'bad'

/** 400, 500 and 600: the only weights the type scale uses. */
export type TextWeight = 'regular' | 'medium' | 'semibold'

interface TextStyleProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'color'> {
  size?: TextSize
  tone?: TextTone
  weight?: TextWeight
  /** Digits of equal width, for numbers that line up or change in place. */
  tabular?: boolean
  /** Cuts the text to one line with an ellipsis. In a row, give the row's text room with `Stack grow`. */
  truncate?: boolean
  /** Lines the text up in its box. Left out, it follows the parent. */
  align?: 'start' | 'center' | 'end'
  children?: ReactNode
}

export interface TextProps extends TextStyleProps {
  /** Geist Mono, for code, keys and identifiers. */
  mono?: boolean
  /** The element to render. Default `span`; use `p` for a paragraph. */
  as?: ElementType
}

export interface HeadingProps extends TextStyleProps {
  /** The heading level: 1 is the page title, 2 a card or section title, 3 a group inside one. */
  level: 1 | 2 | 3 | 4 | 5 | 6
}

const SIZES: Record<TextSize, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
  '2xl': 'text-2xl',
  '3xl': 'text-3xl',
  display: 'text-display',
}

const TONES: Record<TextTone, string> = {
  ink: 'text-ink',
  'ink-2': 'text-ink-2',
  muted: 'text-muted',
  subtle: 'text-subtle',
  faint: 'text-faint',
  accent: 'text-accent',
  ok: 'text-ok',
  warn: 'text-warn',
  bad: 'text-bad',
}

const ALIGNS = { start: 'text-start', center: 'text-center', end: 'text-end' } as const

const WEIGHTS: Record<TextWeight, string> = {
  regular: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
}

/** The size each heading level has when `size` is left out: a page title, a card title, a group, then small labels. */
const HEADING_SIZES: Record<HeadingProps['level'], TextSize> = { 1: '2xl', 2: 'base', 3: 'sm', 4: 'sm', 5: 'xs', 6: 'xs' }

function textClass({ size, tone, weight, tabular, truncate, mono, align }: Pick<TextProps, 'size' | 'tone' | 'weight' | 'tabular' | 'truncate' | 'mono' | 'align'>) {
  return [
    size && SIZES[size],
    tone && TONES[tone],
    weight && WEIGHTS[weight],
    mono && 'font-mono',
    tabular && 'tabular-nums',
    truncate && 'block min-w-0 truncate',
    align && ALIGNS[align],
  ].filter(Boolean).join(' ') || undefined
}

/**
 * Text on the type scale: a size, a color by job and a weight, all from the tokens. Each prop left out is taken from the
 * parent, so `<Text tone="muted">` inside a paragraph changes only the color.
 */
export function Text({ size, tone, weight, mono = false, tabular = false, truncate = false, align, as: Tag = 'span', children, ...rest }: TextProps) {
  return <Tag {...rest} className={textClass({ size, tone, weight, mono, tabular, truncate, align })}>{children}</Tag>
}

/**
 * A heading of the given level, semibold in `ink`. The level sets the document outline and the default size: 24px for
 * a page title (1), 14px for a card or section title (2), 13px for a group (3). `size` changes the size, not the level.
 */
export function Heading({ level, size, tone = 'ink', weight = 'semibold', tabular = false, truncate = false, align, children, ...rest }: HeadingProps) {
  const Tag = `h${level}` as const
  return <Tag {...rest} className={textClass({ size: size ?? HEADING_SIZES[level], tone, weight, tabular, truncate, align })}>{children}</Tag>
}
