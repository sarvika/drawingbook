import { useState, type ReactNode } from 'react'
import { ChevronRight, CircleCheck, CircleDashed, CircleMinus, CircleX } from 'lucide-react'
import { Collapse, cx } from './ui'

export type StepStatus = 'pending' | 'running' | 'done' | 'error' | 'skipped'

export interface StepListItem {
  key: string
  label: ReactNode
  status: StepStatus
  /** A short line under the label: a count, a duration, what went wrong. */
  detail?: ReactNode
  /** More about the step (its input and output, a log), behind a toggle. */
  content?: ReactNode
  /** Starts with `content` shown. */
  defaultOpen?: boolean
}

const statusWords: Record<StepStatus, string> = {
  pending: 'Not started',
  running: 'In progress',
  done: 'Done',
  error: 'Failed',
  skipped: 'Skipped',
}

function StatusIcon({ status }: { status: StepStatus }) {
  switch (status) {
    case 'running':
      return <span className="size-3.5 animate-spin rounded-full border-2 border-accent border-r-transparent motion-reduce:animate-none motion-reduce:border-r-accent/40" />
    case 'done':
      return <CircleCheck className="size-4 text-ok" strokeWidth={2} />
    case 'error':
      return <CircleX className="size-4 text-bad" strokeWidth={2} />
    case 'skipped':
      return <CircleMinus className="size-4 text-faint" strokeWidth={2} />
    default:
      return <CircleDashed className="size-4 text-faint" strokeWidth={2} />
  }
}

function Step({ step, last }: { step: StepListItem; last: boolean }) {
  const [open, setOpen] = useState(step.defaultOpen ?? false)
  const label = (
    <>
      <span className={cx('min-w-0 font-medium', step.status === 'pending' || step.status === 'skipped' ? 'text-muted' : 'text-ink')}>{step.label}</span>
      <span className="sr-only">, {statusWords[step.status]}</span>
    </>
  )
  return (
    <li className="relative flex gap-2.5">
      <div className="flex w-4 flex-none flex-col items-center">
        <span className="grid h-6 place-items-center" aria-hidden><StatusIcon status={step.status} /></span>
        {!last && <span className="w-px flex-1 bg-line" aria-hidden />}
      </div>
      <div className={cx('flex min-w-0 flex-1 flex-col', !last && 'pb-2')}>
        {step.content ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="group/step -mx-1 flex min-h-6 cursor-pointer items-center gap-1 rounded-chip px-1 text-left text-sm hover:bg-ink/5"
          >
            {label}
            <ChevronRight className={cx('size-3.5 flex-none text-subtle transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')} aria-hidden />
          </button>
        ) : (
          <div className="flex min-h-6 items-center text-sm">{label}</div>
        )}
        {step.detail && <div className={cx('text-xs', step.status === 'error' ? 'text-bad' : 'text-subtle')}>{step.detail}</div>}
        {step.content && (
          <Collapse open={open}>
            <div className="pt-1.5 text-sm text-ink-2">{step.content}</div>
          </Collapse>
        )}
      </div>
    </li>
  )
}

/**
 * The steps of work that runs on its own, each with its status: an import, an export, a setup checklist, a task an
 * assistant carries out. Steps that are done have a green check, the running one a turning ring, a failed one a red
 * cross and its reason. A step with `content` opens to show more. For the steps a person goes through in a form, use
 * `Stepper`.
 */
export function StepList({ items, label, className }: { items: readonly StepListItem[]; /** The list's name for screen readers. */ label?: string; className?: string }) {
  return (
    <ol aria-label={label} className={cx('flex flex-col', className)}>
      {items.map((s, i) => <Step key={s.key} step={s} last={i === items.length - 1} />)}
    </ol>
  )
}

export default StepList
