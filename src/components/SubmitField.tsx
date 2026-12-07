import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import { fitHeight } from '../lib/autosize'
import { isMod } from '../lib/keys'
import { IconButton, cx } from './ui'

export interface SubmitFieldProps {
  value: string
  onChange: (value: string) => void
  /** Runs with the text when the person sends it. The caller clears `value` when it has taken the text. */
  onSubmit: (value: string) => void
  /** The field's name for screen readers, for example "Comment" or "Message". */
  label: string
  placeholder?: string
  /**
   * `enter` (default): Enter sends and Shift+Enter starts a new line, for short text. `mod-enter`: Enter starts a new
   * line and ⌘Enter or Ctrl+Enter sends, for longer text such as a note.
   */
  submitOn?: 'enter' | 'mod-enter'
  /** What was sent is being worked on. The field stays editable, sending waits, and the button becomes Stop when `onStop` is given. */
  busy?: boolean
  /** Stops the work in progress (a long request, a reply being written). */
  onStop?: () => void
  disabled?: boolean
  /** Name of the send button. */
  submitLabel?: string
  stopLabel?: string
  /** Controls on the left of the bottom row, such as an attach button or a picker. */
  before?: ReactNode
  /** A short line on the bottom row, such as the key hint or a character count. */
  hint?: ReactNode
  /** The most lines it grows to before it scrolls. */
  maxRows?: number
  autoFocus?: boolean
  className?: string
  ref?: Ref<HTMLTextAreaElement>
}

/**
 * A text field with a send button: a comment box, a reply, a quick note, a question to ask. It grows with its text up
 * to `maxRows` lines. The button is off while the text is empty or `busy`; with `onStop`, a busy field's button stops
 * the work instead. Text being composed with an input method is never sent by Enter.
 */
export function SubmitField({ value, onChange, onSubmit, label, placeholder, submitOn = 'enter', busy = false, onStop, disabled = false, submitLabel = 'Send', stopLabel = 'Stop', before, hint, maxRows = 8, autoFocus, className, ref }: SubmitFieldProps) {
  const field = useRef<HTMLTextAreaElement | null>(null)
  const empty = value.trim() === ''
  const canSend = !empty && !busy && !disabled

  useLayoutEffect(() => {
    if (field.current) fitHeight(field.current, 1, maxRows)
  }, [value, maxRows])

  const send = () => {
    if (canSend) onSubmit(value)
  }

  const stopping = busy && !!onStop
  return (
    <div
      className={cx(
        'flex flex-col rounded-float border border-line bg-field-bg shadow-pill transition-[border-color,box-shadow] duration-150 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15',
        disabled && 'opacity-60',
        className,
      )}
    >
      <textarea
        ref={(el) => {
          field.current = el
          if (typeof ref === 'function') ref(el)
          else if (ref) ref.current = el
        }}
        aria-label={label}
        rows={1}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          const plain = !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey
          const sends = submitOn === 'enter' ? plain : isMod(e) && !e.shiftKey && !e.altKey
          if (!sends) return
          e.preventDefault()
          send()
        }}
        className="w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-sm text-ink outline-none placeholder:text-subtle"
      />
      <div className="flex items-center gap-2 px-2 pb-2">
        {before && <div className="flex min-w-0 items-center gap-1">{before}</div>}
        {hint && <div className="min-w-0 flex-1 truncate pl-1.5 text-xs text-subtle">{hint}</div>}
        <div className="ml-auto flex-none">
          {stopping ? (
            <IconButton label={stopLabel} variant="secondary" size="sm" onClick={onStop}>
              <Square className="size-3 fill-current" aria-hidden />
            </IconButton>
          ) : (
            <IconButton label={submitLabel} variant="primary" size="sm" disabled={!canSend} onClick={send}>
              <ArrowUp className="size-4" aria-hidden />
            </IconButton>
          )}
        </div>
      </div>
    </div>
  )
}

export default SubmitField
