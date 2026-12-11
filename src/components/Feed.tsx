import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { ArrowDown, RotateCcw } from 'lucide-react'
import { useReducedMotion } from '../lib/motion'
import { Avatar, Button, cx } from './ui'
import { stackClass, boxLayout, type Length, type StackGap } from './Stack'

/** How close to the end, in pixels, still counts as at the end. */
const END_SLACK = 32

interface FollowScrollProps {
  children: ReactNode
  /** The name of the region for screen readers, for example "Comments" or "Import log". */
  label: string
  /**
   * `log` (default): new entries are read out politely as they are added; an entry whose content is still changing
   * sets `aria-busy` and is read once it settles. `region` is read out only when the person moves into it.
   */
  role?: 'log' | 'region'
  /** Text of the button that shows when new content arrives below the part in view. */
  jumpLabel?: string
  /** Space between the entries, in steps of 4px as on `Stack`. Default 3 (12px). */
  gap?: StackGap
  /** Space around the entries, on the same scale. Default 4 (16px). */
  padding?: StackGap
  /** Takes the free height of the flex column around it, such as a `Surface` with a `height`. */
  grow?: boolean
  /** A fixed height. Left out, it is as tall as the space it is given. */
  height?: Length
  className?: string
  /** The inner content box, for the caller's own layout. Replaces `gap` and `padding`. */
  contentClassName?: string
  ref?: Ref<HTMLDivElement>
}

/**
 * A scroll area that keeps its end in view while content is added or grows: an activity feed, a job's log, a comment
 * thread, a conversation. When the person has scrolled up to read, it stays where they are and shows a "Jump to latest"
 * button at the bottom; the button, or scrolling back down, starts following again. It opens at the end. It can be
 * focused, so the arrow keys and Page Up and Page Down scroll it. Sticky table headings inside it stick to its top.
 */
export function FollowScroll({ children, label, role = 'log', jumpLabel = 'Jump to latest', gap = 3, padding = 4, grow = false, height, className, contentClassName, ref }: FollowScrollProps) {
  const box = useRef<HTMLDivElement | null>(null)
  const content = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const [behind, setBehind] = useState(false)
  const reduced = useReducedMotion()

  const atEnd = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= END_SLACK

  const toEnd = useCallback((smooth: boolean) => {
    const el = box.current
    if (!el) return
    if (smooth && typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    else el.scrollTop = el.scrollHeight
  }, [])

  // Opens at the end
  useLayoutEffect(() => toEnd(false), [toEnd])

  // Content added or grown: follow it, or say that there is more below
  useEffect(() => {
    const el = content.current
    if (!el) return
    const changed = () => {
      if (following.current) toEnd(false)
      else setBehind(true)
    }
    const mutations = new MutationObserver(changed)
    mutations.observe(el, { childList: true, subtree: true, characterData: true })
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(changed)
    sizes?.observe(el)
    return () => {
      mutations.disconnect()
      sizes?.disconnect()
    }
  }, [toEnd])

  const onScroll = () => {
    const el = box.current
    if (!el) return
    following.current = atEnd(el)
    if (following.current) setBehind(false)
  }

  const jump = () => {
    following.current = true
    setBehind(false)
    toEnd(!reduced)
    box.current?.focus({ preventScroll: true })
  }

  return (
    <div className={cx('relative flex min-h-0 flex-col', grow && 'flex-1', className)} style={height !== undefined ? boxLayout({ height }).style : undefined}>
      <div
        ref={(el) => {
          box.current = el
          if (typeof ref === 'function') ref(el)
          else if (ref) ref.current = el
        }}
        role={role}
        aria-label={label}
        tabIndex={0}
        onScroll={onScroll}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:-outline-offset-2"
        style={{ '--header-h': '0px' } as CSSProperties}
      >
        <div ref={content} className={contentClassName ?? cx(stackClass({ gap }), boxLayout({ padding }).className)}>{children}</div>
      </div>
      {behind && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <Button size="sm" onClick={jump} className="pop-in pointer-events-auto shadow-card">
            <ArrowDown className="size-3.5" aria-hidden />
            {jumpLabel}
          </Button>
        </div>
      )}
    </div>
  )
}

/* ---------- Entry ---------- */

type EntryTone = 'plain' | 'accent' | 'muted'

const entryBoxes: Record<EntryTone, string> = {
  plain: '',
  accent: 'rounded-float bg-accent-soft px-3.5 py-2.5 text-ink',
  muted: 'rounded-float bg-ink/[0.045] px-3.5 py-2.5',
}

interface EntryProps {
  /** Who wrote it. Shown as the name and, unless `avatar` replaces it, an `Avatar`. */
  name?: string
  /** The author's photo. */
  src?: string | null
  /** What the avatar color is chosen from (the author's id). */
  seed?: string | number
  /** Something drawn in place of the avatar, such as an app or bot mark. `null` leaves the space out. */
  avatar?: ReactNode
  /** When it was written, as shown ("2:14 PM", "Yesterday"). */
  time?: ReactNode
  /** The same moment as a machine-readable date, for the `time` element. */
  dateTime?: string
  /** Text after the time, such as "edited". */
  meta?: ReactNode
  children?: ReactNode
  /** Buttons for the entry (copy, reply, edit). They show on hover and focus, and always on touch screens. */
  actions?: ReactNode
  /** `pending`: sent, not yet confirmed (faded, "Sending"). `failed`: not sent ("Not sent" and a retry). */
  status?: 'pending' | 'failed'
  onRetry?: () => void
  /** `end` puts the entry on the right, without the avatar and name: the person's own entry in a conversation. */
  align?: 'start' | 'end'
  /** `accent` or `muted` puts the body in a box; `plain` (default) is text on the surface. */
  tone?: EntryTone
  /** Leaves out the avatar and name, for an entry that follows another by the same author. Keeps the indent. */
  continued?: boolean
  /** Runs the entry-in animation (rise and fade) once; for entries added while the feed is in view. */
  appear?: boolean
  className?: string
}

/**
 * One entry of a feed: a comment, a note, a change in a record's history, a message. The avatar on the left, the name
 * and time on one line, the body under them. In a conversation the person's own entries sit on the right in a soft
 * indigo box (`align="end" tone="accent"`), and the other side's entries are plain, full-width text, so tables and
 * cards in them have room.
 */
export function Entry({ name, src, seed, avatar, time, dateTime, meta, children, actions, status, onRetry, align = 'start', tone = 'plain', continued = false, appear = false, className }: EntryProps) {
  const end = align === 'end'
  const mark = end ? null : avatar !== undefined ? avatar : name ? <Avatar name={name} src={src} seed={seed} size={28} /> : null
  const showHead = !continued && !end && (name || time || meta)
  return (
    <article
      aria-label={name ? `${name}${typeof time === 'string' ? `, ${time}` : ''}` : undefined}
      className={cx('group/entry flex min-w-0 gap-3', end && 'flex-row-reverse', appear && 'entry-in', status === 'pending' && 'opacity-70', className)}
    >
      {mark !== null && <div className="w-7 flex-none">{!continued && mark}</div>}
      <div className={cx('flex min-w-0 flex-col gap-1', end ? 'max-w-[85%] items-end' : 'flex-1')}>
        {showHead && (
          <div className="flex min-w-0 items-baseline gap-2 text-sm">
            {name && <span className="truncate font-semibold text-ink">{name}</span>}
            {time && <time dateTime={dateTime} className="flex-none text-xs text-subtle">{time}</time>}
            {meta && <span className="flex-none text-xs text-faint">{meta}</span>}
          </div>
        )}
        <div className={cx('min-w-0 max-w-full text-sm text-ink-2', entryBoxes[tone])}>{children}</div>
        {(end && time) || status ? (
          <div className="flex items-center gap-2 text-xs text-subtle">
            {end && time && <time dateTime={dateTime}>{time}</time>}
            {status === 'pending' && <span>Sending</span>}
            {status === 'failed' && (
              <span className="flex items-center gap-2 text-bad" role="alert">
                Not sent
                {onRetry && (
                  <Button size="sm" variant="ghost" onClick={onRetry} className="h-6 px-1.5">
                    <RotateCcw className="size-3" aria-hidden />
                    Retry
                  </Button>
                )}
              </span>
            )}
          </div>
        ) : null}
        {actions && (
          <div className="-my-1 -ml-1.5 flex items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/entry:opacity-100 [@media(hover:none)]:opacity-100">
            {actions}
          </div>
        )}
      </div>
    </article>
  )
}

/* ---------- Dots ---------- */

/**
 * Three dots that rise in turn: something is being written or worked on, inline with text ("Working", a reply on its
 * way). For a region that is loading, use `Spinner` or a skeleton. The label is read out once.
 */
export function Dots({ label = 'Working', showLabel = false, className }: { label?: string; /** Shows the label after the dots, not only to screen readers. */ showLabel?: boolean; className?: string }) {
  return (
    <span role="status" className={cx('inline-flex items-center gap-2 text-sm text-subtle', className)}>
      <span className="dots inline-flex h-4 items-center gap-1" aria-hidden>
        <span className="size-1.5 rounded-full bg-current" />
        <span className="size-1.5 rounded-full bg-current" />
        <span className="size-1.5 rounded-full bg-current" />
      </span>
      <span className={showLabel ? undefined : 'sr-only'}>{label}</span>
    </span>
  )
}
