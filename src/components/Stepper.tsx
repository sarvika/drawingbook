import { Children, Fragment, createContext, isValidElement, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { IconButton, cx } from './ui'

export type StepperOrientation = 'horizontal' | 'vertical'
/** `separated`: a bar per step, with the indicator and label under it (beside it when vertical). `on-track`: the indicators sit on one line that runs between them. */
export type StepperTrack = 'separated' | 'on-track'
export type StepperDensity = 'compact' | 'default' | 'comfortable'
/** What a narrow horizontal stepper shows under its track: the current step with Previous and Next, the current step alone, or nothing. */
export type StepperNarrow = 'controls' | 'label' | 'none'
/** A status color for one step. Each also changes the indicator's icon and is read out, so color is not the only cue. */
export type StepState = 'ok' | 'warn' | 'bad'

type Progress = 'done' | 'current' | 'upcoming'

interface StepperContextValue {
  active: number
  orientation: StepperOrientation
  track: StepperTrack
  density: StepperDensity
  onStepClick?: (index: number) => void
  collapsed: boolean
  /** True after the stepper moved forward by one step: the fill grows along the track just covered. Every other change is instant. */
  growing: boolean
  last: number
}

const StepperContext = createContext<StepperContextValue | null>(null)

/** The step children of a Stepper, read for the count and for the narrow summary. */
interface StepInfo {
  step: number
  label: string
  description?: string
  disabled?: boolean
  state?: StepState
  indicator?: StepIndicator
}

function readSteps(children: ReactNode): StepInfo[] {
  return Children.toArray(children).flatMap((c): StepInfo[] => {
    if (!isValidElement(c)) return []
    if (c.type === Fragment) return readSteps((c.props as { children?: ReactNode }).children)
    const props = c.props as Partial<StepProps>
    return typeof props.step === 'number' ? [props as StepProps] : []
  })
}

/** Time for one stretch of track to fill. On-track layouts draw a stretch as two halves, each taking half of it. */
const FILL_MS = 320

interface StepperProps {
  /** Zero-based index of the current step. Steps before it are done; a value past the last step marks every step done. */
  activeStep: number
  /** Step elements. */
  children: ReactNode
  orientation?: StepperOrientation
  /** A bar per step (`separated`) or indicators on one line (`on-track`). */
  track?: StepperTrack
  /** Space around each step. */
  density?: StepperDensity
  /** Makes each step a button, for a flow whose steps can be visited in any order. A disabled step stays focusable but does not act. */
  onStepClick?: (index: number) => void
  /** Accessible name of the list of steps. */
  label?: string
  /** A horizontal stepper hides its labels once each step has less than this many pixels. */
  minStepWidth?: number
  /** What shows under a horizontal stepper that has hidden its labels. Previous and Next appear only with `onStepClick`. */
  narrow?: StepperNarrow
  className?: string
}

/**
 * The steps of a multi-step flow (a form, a setup, a checkout) as an ordered list: done steps, the current one and the
 * ones ahead. Each step has a 4px bar (or, with `track="on-track"`, sits on one line between the indicators) that fills
 * as the flow moves forward. Moving forward one step grows the fill along the track it covered; going back, jumping
 * ahead and reduced motion change it at once. A horizontal stepper too narrow for its labels keeps the bars, hides the
 * labels (screen readers still hear them) and shows the current step under the track.
 */
export function Stepper({
  activeStep,
  children,
  orientation = 'horizontal',
  track = 'separated',
  density = 'default',
  onStepClick,
  label = 'Progress',
  minStepWidth = 112,
  narrow = 'controls',
  className,
}: StepperProps) {
  const steps = readSteps(children)
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number | null>(null)

  // The fill grows only when the flow moved forward by exactly one step since the last render
  const [seen, setSeen] = useState(activeStep)
  const [growing, setGrowing] = useState(false)
  if (seen !== activeStep) {
    setSeen(activeStep)
    setGrowing(activeStep - seen === 1)
  }

  useLayoutEffect(() => {
    const el = frame.current
    if (!el || orientation !== 'horizontal' || typeof ResizeObserver === 'undefined') return
    const measure = () => setWidth(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [orientation])

  const collapsed = orientation === 'horizontal' && width !== null && steps.length > 0 && width / steps.length < minStepWidth
  const ctx: StepperContextValue = { active: activeStep, orientation, track, density, onStepClick, collapsed, growing, last: steps.length - 1 }
  const gap = orientation === 'vertical' ? 'flex-col' : track === 'separated' ? 'gap-1.5' : ''

  return (
    <div ref={frame} className={cx('min-w-0', className)}>
      <ol aria-label={label} className={cx('flex', gap)}>
        <StepperContext.Provider value={ctx}>{children}</StepperContext.Provider>
      </ol>
      {collapsed && narrow !== 'none' && <Summary steps={steps} active={activeStep} track={track} onStepClick={narrow === 'controls' ? onStepClick : undefined} />}
    </div>
  )
}

/** The row under a narrow horizontal stepper: the current step's label and, with `onStepClick`, Previous and Next. */
function Summary({ steps, active, track, onStepClick }: { steps: StepInfo[]; active: number; track: StepperTrack; onStepClick?: (index: number) => void }) {
  const current = steps.find((s) => s.step === active)
  const enabled = steps.filter((s) => !s.disabled).map((s) => s.step)
  const prev = enabled.filter((i) => i < active).at(-1)
  const next = enabled.find((i) => i > active)
  const nameOf = (i: number | undefined) => steps.find((s) => s.step === i)?.label
  return (
    <div className="mt-2.5 flex items-center gap-2">
      {/* The steps above already give every name to screen readers, so this text is for the eye only */}
      <div className="flex min-w-0 flex-1 items-center gap-2" aria-hidden>
        {current && track === 'separated' && <Indicator index={current.step} progress="current" state={current.state} indicator={current.indicator} />}
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-ink">{current ? current.label : 'Done'}</div>
          <div className="tabular text-xs text-subtle">
            {current ? `Step ${active + 1} of ${steps.length}` : `All ${steps.length} steps`}
          </div>
        </div>
      </div>
      {onStepClick && (
        <div className="flex flex-none gap-1">
          <IconButton size="sm" label={prev === undefined ? 'Previous step' : `Previous step: ${nameOf(prev)}`} disabled={prev === undefined} onClick={() => prev !== undefined && onStepClick(prev)}>
            <ChevronLeft className="size-4" aria-hidden />
          </IconButton>
          <IconButton size="sm" label={next === undefined ? 'Next step' : `Next step: ${nameOf(next)}`} disabled={next === undefined} onClick={() => next !== undefined && onStepClick(next)}>
            <ChevronRight className="size-4" aria-hidden />
          </IconButton>
        </div>
      )}
    </div>
  )
}

/** `auto`: the number, then a check once done. `number`: always the number. `none`: no indicator. Or any node, such as an icon. */
export type StepIndicator = 'auto' | 'number' | 'none' | ReactNode

export interface StepProps {
  /** Zero-based index of the step; with the Stepper's `activeStep` it decides whether the step is done, current or ahead. */
  step: number
  /** Kept to one line in a horizontal stepper and cut with an ellipsis when it does not fit. */
  label: string
  /** A line under the label. */
  description?: string
  /** Content under the label, such as the fields of the step in a vertical stepper. Hidden while a horizontal stepper is narrow. */
  children?: ReactNode
  /** A status for this step: colors its indicator and bar, shows an icon for the number and is read out with the label. */
  state?: StepState
  /** What the circle shows: the number then a check (`auto`), always the number, nothing, or a node such as an icon. */
  indicator?: StepIndicator
  /** Dims the step; with `onStepClick` it stays focusable but does not act. */
  disabled?: boolean
  /** Adds "Optional" after the label. */
  optional?: boolean
  /** Content at the end of the label row, such as a count or a badge. */
  endContent?: ReactNode
  /** Space around this step; the Stepper's density when not set. */
  density?: StepperDensity
}

const stateIcon = { ok: Check, warn: AlertTriangle, bad: X } as const
const stateWords: Record<StepState, string> = { ok: 'done', warn: 'needs attention', bad: 'has a problem' }
const progressWords: Record<Progress, string> = { done: 'completed', current: '', upcoming: 'not started' }

const fillColor: Record<StepState | 'accent', string> = { accent: 'bg-accent', ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad' }

/** The badge at the start of a step: a number, a check, a status icon or a custom node. */
function Indicator({ index, progress, state, indicator = 'auto', disabled }: { index: number; progress: Progress; state?: StepState; indicator?: StepIndicator; disabled?: boolean }) {
  if (indicator === 'none') return null
  const custom = indicator !== 'auto' && indicator !== 'number'
  const Icon = indicator === 'auto' ? (state ? stateIcon[state] : progress === 'done' ? Check : null) : null
  const tone =
    state === 'warn' ? (progress === 'upcoming' ? 'bg-surface text-warn ring-1 ring-warn' : 'bg-warn-soft text-warn ring-1 ring-warn')
    : state === 'bad' ? (progress === 'done' ? 'bg-bad text-on-accent' : 'bg-bad-soft text-bad ring-1 ring-bad')
    : state === 'ok' ? (progress === 'current' ? 'bg-surface text-ok ring-2 ring-ok' : progress === 'done' ? 'bg-ok text-on-accent' : 'bg-surface text-ok ring-1 ring-ok')
    : progress === 'done' ? 'bg-accent text-on-accent'
    : progress === 'current' ? 'bg-surface text-accent ring-2 ring-accent'
    : 'bg-surface text-subtle ring-1 ring-line-strong'
  return (
    <span
      className={cx(
        'step-indicator tabular grid size-6 flex-none place-items-center rounded-full text-xs font-semibold ring-inset transition-[background-color,color,box-shadow] duration-200 motion-reduce:transition-none',
        tone,
        disabled && 'opacity-45',
      )}
      aria-hidden
    >
      {custom ? indicator : Icon ? <Icon className="size-3.5" strokeWidth={2.6} /> : index + 1}
    </span>
  )
}

/** One stretch of track. `filled` paints it; `delay` holds the fill so the halves of an on-track stretch run in order. */
function Fill({ filled, vertical, growing, delay = 0, half, color, className }: { filled: boolean; vertical?: boolean; growing: boolean; delay?: number; half?: boolean; color: string; className?: string }) {
  const ms = half ? FILL_MS / 2 : FILL_MS
  return (
    <span className={cx('block overflow-hidden rounded-full bg-track', className)} aria-hidden>
      <span
        className={cx('absolute inset-0 block rounded-[inherit] motion-reduce:transition-none', color, vertical ? 'origin-top' : 'origin-left', growing && 'transition-[scale] ease-linear')}
        style={{ scale: filled ? '1 1' : vertical ? '1 0' : '0 1', transitionDuration: growing ? `${ms}ms` : undefined, transitionDelay: growing && filled ? `${delay}ms` : undefined }}
      />
    </span>
  )
}

const rowGap: Record<StepperDensity, string> = { compact: 'gap-2', default: 'gap-2.5', comfortable: 'gap-3.5' }
const stepEnd: Record<StepperDensity, string> = { compact: 'pb-3', default: 'pb-5', comfortable: 'pb-8' }

/**
 * One step of a Stepper: its bar or stretch of track, the indicator, the label and an optional description and content.
 * Done, current or ahead comes from the Stepper's `activeStep`. With the Stepper's `onStepClick` the step is a button.
 */
export function Step({ step, label, description, children, state, indicator = 'auto', disabled = false, optional = false, endContent, density }: StepProps) {
  const ctx = useContext(StepperContext)
  if (!ctx) throw new Error('Step must be inside a Stepper')
  const { active, orientation, track, onStepClick, collapsed, growing, last } = ctx
  const space = density ?? ctx.density
  const progress: Progress = step < active ? 'done' : step === active ? 'current' : 'upcoming'
  const vertical = orientation === 'vertical'
  const color = fillColor[state ?? 'accent']
  const clickable = !!onStepClick && !collapsed
  const current = progress === 'current' ? ('step' as const) : undefined
  const grow = growing && step === active

  const words = [progressWords[progress], state && stateWords[state]].filter(Boolean).join(', ')
  const centered = track === 'on-track' && !vertical
  const text = (
    <span className="min-w-0 flex-1">
      <span className={cx('flex min-w-0 items-baseline gap-1.5', centered && 'justify-center')}>
        <span
          className={cx(
            'text-sm transition-colors duration-150',
            !vertical && 'truncate',
            progress === 'current' ? 'font-semibold text-ink' : progress === 'done' ? 'font-medium text-ink-2' : 'font-medium text-muted',
            disabled && 'opacity-45',
            clickable && !disabled && 'group-hover/step:text-ink group-hover/step:underline group-hover/step:decoration-ink/30 group-hover/step:underline-offset-[3px]',
          )}
        >
          {label}
        </span>
        {optional && <span className="flex-none text-xs text-subtle">Optional</span>}
        {words && <span className="sr-only">({words})</span>}
      </span>
      {description && <span className={cx('mt-0.5 block text-xs text-subtle', disabled && 'opacity-45')}>{description}</span>}
    </span>
  )

  const liCurrent = clickable ? undefined : current
  const body = children !== undefined && <div className={cx(vertical ? 'mt-3' : 'mt-2', collapsed && 'hidden')}>{children}</div>
  const end = endContent !== undefined && <span className="ml-auto flex-none pl-2">{endContent}</span>

  // The part that acts when the stepper has onStepClick: a button, or a plain element otherwise
  const head = (className: string, inner: ReactNode) =>
    clickable ? (
      <button
        type="button"
        aria-current={current}
        aria-disabled={disabled || undefined}
        onClick={() => { if (!disabled) onStepClick(step) }}
        className={cx('group/step cursor-pointer rounded-item text-left focus-visible:outline-offset-2', disabled && 'cursor-not-allowed', className)}
      >
        {inner}
      </button>
    ) : (
      <div className={className}>{inner}</div>
    )
  const mark = (on: StepIndicator) => <Indicator index={step} progress={progress} state={state} indicator={on} disabled={disabled} />
  // On the track an indicator is always drawn, so the line has a node to meet
  const trackMark = mark(indicator === 'none' ? 'number' : indicator)

  if (track === 'separated') {
    if (vertical) {
      return (
        <li className="flex gap-3" aria-current={liCurrent} data-progress={progress}>
          <Fill filled={progress !== 'upcoming'} vertical growing={grow} color={color} className="relative w-1 flex-none" />
          <div className={cx('min-w-0 flex-1', step < last && stepEnd[space])}>
            {head('flex w-full items-center gap-2.5', <>{mark(indicator)}<span className="flex min-w-0 flex-1 items-center">{text}{end}</span></>)}
            {body}
          </div>
        </li>
      )
    }
    return (
      <li className={cx('flex min-w-0 flex-1 flex-col', !collapsed && rowGap[space])} aria-current={liCurrent} data-progress={progress}>
        <Fill filled={progress !== 'upcoming'} growing={grow} color={color} className="relative h-1" />
        {/* The label area stretches to the tallest step of the row, so every indicator sits on one line through its middle */}
        <div className={cx('flex flex-1 flex-col', collapsed && 'sr-only')}>
          {head('flex w-full min-w-0 flex-1 items-center gap-2', <>{mark(indicator)}<span className="flex min-w-0 flex-1 items-center">{text}{end}</span></>)}
          {body}
        </div>
      </li>
    )
  }

  // On the track, vertical: the line under an indicator runs to the next one and belongs to the earlier step
  if (vertical) {
    return (
      <li className={cx('relative', step < last && stepEnd[space])} aria-current={liCurrent} data-progress={progress}>
        {step < last && (
          <Fill
            filled={step < active}
            vertical
            growing={growing && step === active - 1}
            color={color}
            className="step-connector absolute top-[calc(1.5rem+var(--step-connector-gap,0.25rem))] bottom-[var(--step-connector-gap,0.25rem)] left-[calc(0.75rem-1px)] w-0.5"
          />
        )}
        {head('flex w-full items-start gap-3', <>{trackMark}<span className="flex min-w-0 flex-1 items-start pt-0.5">{text}{end}</span></>)}
        {body && <div className="pl-9">{body}</div>}
      </li>
    )
  }

  // On the track, horizontal: the line between two indicators is drawn as a half on each side, filled in order
  const half = 'step-connector relative h-0.5 flex-1'
  return (
    <li className="flex min-w-0 flex-1 flex-col" aria-current={liCurrent} data-progress={progress}>
      {head(
        cx('flex w-full min-w-0 flex-col items-center', !collapsed && rowGap[space]),
        <>
          <span className="flex w-full items-center gap-[var(--step-connector-gap,0.25rem)]">
            <Fill filled={step <= active} half growing={growing && step === active} delay={FILL_MS / 2} color={color} className={cx(half, 'rounded-l-none', step === 0 && 'invisible')} />
            {trackMark}
            <Fill filled={step < active} half growing={growing && step === active - 1} color={color} className={cx(half, 'rounded-r-none', step === last && 'invisible')} />
          </span>
          <span className={cx('flex w-full min-w-0 justify-center px-1 text-center', collapsed && 'sr-only')}>{text}{end}</span>
        </>,
      )}
      {body}
    </li>
  )
}
