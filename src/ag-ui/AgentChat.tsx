import { Component, useState, type ReactNode } from 'react'
import { Brain, RotateCcw, Sparkles } from 'lucide-react'
import { Button, Notice, Skeleton } from '../components/ui'
import { ChipGroup } from '../components/Choices'
import { CodeBlock } from '../components/CodeBlock'
import { CopyButton, Disclosure } from '../components/Details'
import { Dots, Entry, FollowScroll } from '../components/Feed'
import { Markdown } from '../components/Markdown'
import { StepList, type StepStatus } from '../components/StepList'
import { SubmitField } from '../components/SubmitField'
import { cx } from '../components/ui'
import { defaultActivities, type ActivityRenderer } from './activities'
import { defaultCatalog, type CatalogEntry } from './catalog'
import { parsePartialJson } from './json'
import type { AgentItem } from './reducer'
import { checkSchema } from './schema'
import { useAgent, type AgentLike, type UseAgentOptions } from './useAgent'

type ToolItem = Extract<AgentItem, { kind: 'tool' }>

const pretty = (text: string | undefined): string => {
  if (!text) return ''
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

const parsed = (text: string | undefined): unknown => {
  if (text === undefined) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}


/** A tool call drawn as one step: for tools outside the catalog (run by the agent), and for calls that could not be drawn. */
export function ToolCallStep({ item, error }: { item: ToolItem; error?: string }) {
  const status: StepStatus = error || item.error ? 'error' : item.status === 'done' ? 'done' : 'running'
  return (
    <StepList
      items={[{
        key: item.id,
        label: item.name,
        status,
        detail: error ?? item.error,
        content: (
          <div className="flex flex-col gap-2">
            {item.args && <CodeBlock>{pretty(item.args)}</CodeBlock>}
            {item.result !== undefined && <CodeBlock>{pretty(item.result)}</CodeBlock>}
          </div>
        ),
      }]}
    />
  )
}

/** Keeps a part that fails to draw from taking the conversation down with it. */
class DrawBoundary extends Component<{ fallback: (error: Error) => ReactNode; children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  override render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children
  }
}

/**
 * A tool call: drawn by its catalog entry once its arguments can be read, with a placeholder while they arrive. Calls
 * to tools outside the catalog, and calls whose arguments do not fit the schema, show as a step.
 */
export function ToolCallView({ item, catalog, respond, send = () => {}, stale = false }: {
  item: ToolItem
  catalog: readonly CatalogEntry[]
  respond: (toolCallId: string, result: unknown) => void
  /** Sends a message as the person (`useAgent().send`), for tools that offer replies. */
  send?: (text: string) => void
  /** The person has written since this call. */
  stale?: boolean
}) {
  const entry = catalog.find((e) => e.name === item.name)
  if (!entry) return <ToolCallStep item={item} />
  const partial = item.status === 'streaming'
  const args = parsePartialJson(item.args)
  const placeholder = <Skeleton className="h-24 w-full rounded-float" />
  if (partial && (args === undefined || entry.interactive)) return placeholder
  const problems = checkSchema(entry.parameters, args ?? {}, partial)
  if (problems.length) return partial ? placeholder : <ToolCallStep item={item} error={`Could not show this: ${problems[0]}`} />
  return (
    <DrawBoundary fallback={(e) => <ToolCallStep item={item} error={`Could not show this: ${e.message}`} />}>
      {entry.render(args as Record<string, unknown>, { partial, result: parsed(item.result), respond: (r) => respond(item.id, r), send, stale })}
    </DrawBoundary>
  )
}

/** The agent's reasoning: open while it is being written, then folded under "Thinking". */
function ReasoningView({ text, streaming }: { text: string; streaming: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <Disclosure label={streaming ? 'Thinking' : 'Thought'} icon={Brain} open={streaming || open} onOpenChange={setOpen}>
      <div className="border-l-2 border-line pl-3">
        <Markdown streaming={streaming} className="text-muted">{text}</Markdown>
      </div>
    </Disclosure>
  )
}

/** The default mark of the assistant: a sparkle on the soft indigo tint. */
function AssistantMark() {
  return (
    <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/15" aria-hidden>
      <Sparkles className="size-3.5" />
    </span>
  )
}

export interface AgentChatProps extends UseAgentOptions {
  /** The agent: an `HttpAgent` or any other `AbstractAgent` from `@ag-ui/client`. */
  agent: AgentLike
  /** Draws activity messages by their type. Defaults to `defaultActivities` (PLAN, SEARCH). */
  activities?: Readonly<Record<string, ActivityRenderer>>
  /** The name of the conversation for screen readers. */
  label?: string
  /** The name shown on the agent's entries. */
  assistantName?: string
  /** Drawn in place of the agent's avatar. */
  assistantAvatar?: ReactNode
  /** Questions to start with, shown as chips while the conversation is empty. */
  suggestions?: readonly string[]
  /** Shown while the conversation is empty, above the suggestions. */
  empty?: ReactNode
  placeholder?: string
  /** Styles fenced code in replies (see `Markdown`). */
  highlight?: (code: string, language: string | undefined) => ReactNode
  /** Takes the free height of the flex column around it, such as a `Surface` with a `height`. */
  grow?: boolean
  className?: string
}

/**
 * A conversation with an AG-UI agent, made of the general parts: a `FollowScroll` of `Entry`s, replies in `Markdown`,
 * tool calls drawn through the catalog, activities, reasoning in a `Disclosure`, and a `SubmitField` that stops the
 * run while it is in progress. It fills the height it is given. For another layout, use `useAgent` and the parts.
 */
export function AgentChat({ agent, catalog = defaultCatalog, activities = defaultActivities, label = 'Conversation', assistantName = 'Assistant', assistantAvatar, suggestions, empty, placeholder = 'Ask a question', highlight, grow = false, className, ...options }: AgentChatProps) {
  const { view, send, stop, retry, respond } = useAgent(agent, { catalog, ...options })
  const [draft, setDraft] = useState('')
  const mark = assistantAvatar ?? <AssistantMark />

  const submit = (text: string) => {
    send(text)
    setDraft('')
  }

  const items = view.items.filter((it) => !(it.kind === 'text' && (it.role === 'system' || it.role === 'developer')))
  const busy = items.some((it) => (it.kind === 'text' || it.kind === 'reasoning') && it.streaming) || items.some((it) => it.kind === 'tool' && it.status === 'streaming')
  const step = view.steps.findLast((s) => s.status === 'running')

  // The copy button goes on the last text of each of the agent's turns, not on text that a card or step follows
  const turnEnds = new Set<string>()
  items.forEach((it, i) => {
    const next = items[i + 1]
    if (it.kind === 'text' && it.role !== 'user' && (!next || (next.kind === 'text' && next.role === 'user'))) turnEnds.add(it.id)
  })

  // Calls that a message from the person follows: their questions and suggestions no longer apply
  const lastUser = items.findLastIndex((it) => it.kind === 'text' && it.role === 'user')
  const stale = new Set(items.slice(0, Math.max(0, lastUser)).flatMap((it) => (it.kind === 'tool' ? [it.id] : [])))

  const rows: ReactNode[] = []
  let prevAgent = false
  for (const it of items) {
    if (it.kind === 'text' && it.role === 'user') {
      rows.push(<Entry key={it.id} align="end" tone="accent"><span className="whitespace-pre-wrap">{it.text}</span></Entry>)
      prevAgent = false
      continue
    }
    const body =
      it.kind === 'text' ? <Markdown streaming={it.streaming} highlight={highlight}>{it.text}</Markdown>
      : it.kind === 'reasoning' ? <ReasoningView text={it.text} streaming={it.streaming} />
      : it.kind === 'tool' ? <ToolCallView item={it} catalog={catalog} respond={respond} send={submit} stale={stale.has(it.id)} />
      : activities[it.activityType] ? <DrawBoundary fallback={() => <CodeBlock language="json">{JSON.stringify(it.content, null, 2)}</CodeBlock>}>{activities[it.activityType]!(it.content)}</DrawBoundary>
      : <CodeBlock language="json">{JSON.stringify(it.content, null, 2)}</CodeBlock>
    rows.push(
      <Entry
        key={`${it.kind}-${it.id}`}
        name={assistantName}
        avatar={mark}
        continued={prevAgent}
        actions={it.kind === 'text' && !it.streaming && it.text && turnEnds.has(it.id) ? <CopyButton value={it.text} label="Copy reply" /> : undefined}
      >
        {body}
      </Entry>,
    )
    prevAgent = true
  }
  if (view.running && !busy) {
    rows.push(
      <Entry key="working" name={assistantName} avatar={mark} continued={prevAgent}>
        <Dots label={step ? step.name : 'Working'} showLabel={!!step} />
      </Entry>,
    )
  }

  return (
    <div className={cx('flex min-h-0 flex-col', grow && 'flex-1', className)}>
      <FollowScroll label={label} grow gap={5}>
        {items.length === 0 && !view.running && (empty ?? <p className="py-6 text-center text-sm text-subtle">Ask a question to start.</p>)}
        {rows}
        {view.error && (
          <Notice tone="bad" variant="soft" title="The reply stopped" action={<Button size="sm" onClick={retry}><RotateCcw className="size-3.5" aria-hidden />Try again</Button>}>
            {view.error.message}
          </Notice>
        )}
      </FollowScroll>
      <div className="flex flex-col gap-3 px-4 pb-4">
        {items.length === 0 && suggestions && suggestions.length > 0 && (
          <ChipGroup label="Suggested questions" items={suggestions.map((s) => ({ value: s, label: s }))} onPick={submit} />
        )}
        <SubmitField label="Message" value={draft} onChange={setDraft} onSubmit={submit} placeholder={placeholder} busy={view.running} onStop={stop} />
      </div>
    </div>
  )
}
