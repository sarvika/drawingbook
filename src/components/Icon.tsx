import type { LucideIcon } from 'lucide-react'

/** Icon sizes: 10, 12, 14, 16 and 20px. `md` (16px) is the size of buttons, menus and card titles. */
export type IconSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg'

/** Icon colors by job. Left out, the icon takes the color of its text. */
export type IconTone = 'icon' | 'ink' | 'ink-2' | 'muted' | 'subtle' | 'faint' | 'accent' | 'ok' | 'warn' | 'bad'

export interface IconProps {
  /** A Lucide icon component, such as `Package`. */
  icon: LucideIcon
  /** Default `md` (16px). */
  size?: IconSize
  tone?: IconTone
  /** Lucide's stroke width. Default 2; navigation uses 1.6, menus and card titles 1.9. */
  strokeWidth?: number
  /** The icon's name for screen readers, when it carries meaning that no text next to it gives. Left out, it is hidden from them. */
  label?: string
}

export const ICON_SIZES: Record<IconSize, string> = { '2xs': 'size-2.5', xs: 'size-3', sm: 'size-3.5', md: 'size-4', lg: 'size-5' }

const TONES: Record<IconTone, string> = {
  icon: 'text-icon',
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

/** A Lucide icon on the icon size scale, in a color by job. It does not shrink in a row. */
export function Icon({ icon: Glyph, size = 'md', tone, strokeWidth, label }: IconProps) {
  const className = ['flex-none', ICON_SIZES[size], tone && TONES[tone]].filter(Boolean).join(' ')
  return label
    ? <Glyph className={className} strokeWidth={strokeWidth} role="img" aria-label={label} />
    : <Glyph className={className} strokeWidth={strokeWidth} aria-hidden />
}

/** The fill of an `IconMark`: `soft` is a pale tint with a dark icon, `solid` a full color with a white icon. */
export type IconMarkVariant = 'soft' | 'solid'

/** The color of an `IconMark`. */
export type IconMarkTone = 'accent' | 'gray' | 'ok' | 'warn' | 'bad'

export interface IconMarkProps {
  icon: LucideIcon
  /** The width and height in pixels: 20, 24, 28, 32, 40 or 48. Default 28. The icon is about half of it. */
  size?: 20 | 24 | 28 | 32 | 40 | 48
  /** Default `soft`. */
  variant?: IconMarkVariant
  /** Default `accent`. */
  tone?: IconMarkTone
  /** `circle` for a person or an agent, `square` for an app, a brand or a file type. Default `circle`. */
  shape?: 'circle' | 'square'
  label?: string
}

const MARK_SIZES: Record<NonNullable<IconMarkProps['size']>, { box: string; icon: IconSize }> = {
  20: { box: 'size-5', icon: 'xs' },
  24: { box: 'size-6', icon: 'xs' },
  28: { box: 'size-7', icon: 'sm' },
  32: { box: 'size-8', icon: 'md' },
  40: { box: 'size-10', icon: 'lg' },
  48: { box: 'size-12', icon: 'lg' },
}

const MARK_FILLS: Record<IconMarkVariant, Record<IconMarkTone, string>> = {
  soft: {
    accent: 'bg-accent-soft text-accent-ink',
    gray: 'bg-tonal text-icon',
    ok: 'bg-ok-soft text-ok',
    warn: 'bg-warn-soft text-warn',
    bad: 'bg-bad-soft text-bad',
  },
  solid: {
    accent: 'bg-accent text-on-primary',
    gray: 'bg-inverse text-surface',
    ok: 'bg-ok text-on-accent',
    warn: 'bg-warn text-on-accent',
    bad: 'bg-bad-solid text-on-bad-solid',
  },
}

/**
 * An icon on a filled circle or square: the avatar of an agent or a feed event, a brand logo, the mark of a file type.
 * For a person, use `Avatar`.
 */
export function IconMark({ icon, size = 28, variant = 'soft', tone = 'accent', shape = 'circle', label }: IconMarkProps) {
  const s = MARK_SIZES[size]
  return (
    <span className={['grid flex-none place-items-center', s.box, shape === 'circle' ? 'rounded-full' : 'rounded-control', MARK_FILLS[variant][tone]].join(' ')}>
      <Icon icon={icon} size={s.icon} label={label} />
    </span>
  )
}
