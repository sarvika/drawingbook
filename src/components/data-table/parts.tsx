import { useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Minus, type LucideIcon } from 'lucide-react'
import Popover from '../Popover'
import { cx } from '../ui'

/** The small parts of the data table: a button with a panel, a check box and a switch. */

/**
 * A toolbar button that opens a small panel under it: the same `Popover` as Sort & group, Filters and Export, and the same
 * button look (soft accent while open, a small number for what is on).
 */
export function PanelButton({ label, icon: Icon, badge, width = 280, children }: { label: string; icon: LucideIcon; /** A small number on the button, for what is on. */ badge?: number; width?: number; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={button}
        type="button"
        data-shortcut={label === 'Columns' ? 'columns' : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cx('group/pb relative inline-flex h-8 flex-none cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium transition-[translate,scale,box-shadow,background-color,color] duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.97] max-sm:h-11 motion-reduce:transition-none motion-reduce:hover:translate-y-0', open ? 'bg-accent-soft text-accent-ink ring-1 ring-accent/20' : 'bg-field-bg text-ink shadow-pill ring-1 ring-ink/10 hover:shadow-card hover:ring-ink/20')}
      >
        <Icon className="size-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-hover/pb:scale-110 motion-reduce:transition-none" aria-hidden />{label}
        <ChevronDown className={cx('size-3.5 transition-transform duration-200 motion-reduce:transition-none', open ? 'rotate-180' : 'text-subtle')} aria-hidden />
        {badge !== undefined && badge > 0 && <span key={badge} className="pop-in grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-accent px-1 text-xs font-semibold tabular-nums text-on-accent">{badge}</span>}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={button} label={label} width={width}>
        {children(() => setOpen(false))}
      </Popover>
    </>
  )
}

/** A check box that can be half-ticked (`indeterminate`): the check draws in, and the box shrinks on press. */
export function CheckBox({ checked, indeterminate = false, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: (next: boolean, e: { shiftKey: boolean }) => void; label: string }) {
  const on = checked || indeterminate
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked, { shiftKey: e.shiftKey })
      }}
      className={cx('grid size-4 flex-none cursor-pointer place-items-center rounded-[5px] border transition-[background-color,border-color,transform] duration-150 hover:scale-110 active:scale-90 motion-reduce:transition-none max-sm:size-5', on ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-field-bg hover:border-accent')}
    >
      {indeterminate ? <Minus key="m" className="pop-in size-3" strokeWidth={3} aria-hidden /> : checked ? <Check key="c" className="check-draw size-3" strokeWidth={3} aria-hidden /> : null}
    </button>
  )
}

/** A small on/off switch. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cx('relative h-[18px] w-8 flex-none cursor-pointer rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none', on ? 'bg-accent' : 'bg-ink/15')}
    >
      <span className={cx('absolute left-0.5 top-0.5 size-3.5 rounded-full bg-on-fixed shadow-pill transition-transform duration-200 ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none', on && 'translate-x-3.5')} />
    </button>
  )
}
