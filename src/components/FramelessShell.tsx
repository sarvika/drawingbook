import { useLayoutEffect, type ReactNode } from 'react'
import { cx } from './ui'
import { Brand, type BrandProps } from './ShellParts'
import type { ShellBackground, ShellWidth } from './AppShell'

/**
 * How wide the page is on a frameless page:
 * - `form`: at most 400px, centered. For sign-in, sign-up, password reset and other short forms.
 * - `narrow`: at most 960px, centered. For onboarding steps, terms and other reading.
 * - `fixed`: at most 1280px, centered.
 * - `fluid`: the full width of the window, less the padding.
 */
export type FramelessWidth = 'form' | ShellWidth

/** The page's maximum width for each width mode, not counting the padding (16px a side, 32px from md). */
export const FRAMELESS_WIDTHS: Record<FramelessWidth, number | null> = { form: 400, narrow: 960, fixed: 1280, fluid: null }

const widthClass: Record<FramelessWidth, string> = {
  form: 'max-w-[400px]',
  narrow: 'max-w-[960px]',
  fixed: 'max-w-[1280px]',
  fluid: '',
}

const CUSTOM_PROPERTIES = ['--shell-bg-image', '--shell-bg-image-dark', '--shell-bg-size', '--shell-bg-position', '--shell-bg-repeat'] as const

/**
 * Sets the page background as `data-background` on <html> before paint, and removes it on unmount. A custom background
 * also sets its values as `--shell-bg-*` properties on <html>. See ShellBackground.
 */
export function useShellBackground(background: ShellBackground) {
  const custom = typeof background === 'string' ? null : background
  const preset = typeof background === 'string' ? background : 'custom'
  const image = custom?.image
  const darkImage = custom?.darkImage
  const size = custom?.size
  const position = custom?.position
  const repeat = custom?.repeat
  useLayoutEffect(() => {
    const root = document.documentElement
    if (preset === 'glow') delete root.dataset.background
    else root.dataset.background = preset
    const values = [image, darkImage, size, position, repeat]
    CUSTOM_PROPERTIES.forEach((name, i) => {
      const value = values[i]
      if (value) root.style.setProperty(name, value)
      else root.style.removeProperty(name)
    })
    return () => {
      delete root.dataset.background
      CUSTOM_PROPERTIES.forEach((name) => root.style.removeProperty(name))
    }
  }, [preset, image, darkImage, size, position, repeat])
}

export interface FramelessShellProps {
  /** The brand at the top left. Leave it out to show none, such as when the page shows its own logo above a form. */
  brand?: BrandProps
  /** The page background. Default `glow`. See ShellBackground. */
  background?: ShellBackground
  /** How wide the page is. Default `form`. See FramelessWidth. */
  width?: FramelessWidth
  /** Where the page sits: `center` in the middle of the window (the default), or at the `top` for pages that scroll. */
  align?: 'center' | 'top'
  /** Controls at the top right, such as a theme switch or a link to sign up. */
  actions?: ReactNode
  /** A row at the foot of the window, such as the terms and privacy links or a copyright line. */
  footer?: ReactNode
  children: ReactNode
}

/**
 * A page without the app's frame: no side menu, header bar or account menu. The page sits on the shell's background,
 * centered, with the brand and `actions` in the corners above it and `footer` under it. For pages a person sees before
 * they are signed in or outside the app's pages, such as sign-in, sign-up, password reset, an invitation or an error.
 */
export default function FramelessShell({ brand, background = 'glow', width = 'form', align = 'center', actions, footer, children }: FramelessShellProps) {
  useShellBackground(background)
  return (
    <div className="flex min-h-full flex-col">
      {(brand || actions) && (
        <header className="flex min-h-14 items-center justify-between gap-4 px-4 pt-4 md:px-8 md:pt-5">
          {brand ? <Brand {...brand} /> : <span />}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      {/* Nothing is sticky above the page: --header-h is 0 */}
      <main className="page-in flex w-full flex-1 flex-col px-4 py-8 [--header-h:0px] [--sticky-top:1rem] md:px-8 md:py-12">
        <div className={cx('mx-auto flex w-full flex-col gap-6', widthClass[width], align === 'center' && 'my-auto')}>{children}</div>
      </main>
      {footer && <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 pb-6 text-sm text-subtle">{footer}</footer>}
    </div>
  )
}
