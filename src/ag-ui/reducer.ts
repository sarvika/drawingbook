// The state of a conversation with an agent, built from AG-UI events. A pure function, so it works with any source of
// events: the AG-UI client, a test, a recorded run.
import { applyPatch, type PatchOperation } from './json'

/**
 * An AG-UI event. The events of `@ag-ui/core` fit this shape; it is kept loose so the reducer needs nothing from that
 * package at run time and accepts events from any source.
 */
export interface AgentEvent {
  type: string
  // Event fields differ by type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [field: string]: any
}

/** An AG-UI message, as in `@ag-ui/core` (`Message`), loosely typed for the same reason as `AgentEvent`. */
export interface AgentMessage {
  id: string
  role: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content?: any
  toolCalls?: { id: string; type?: string; function: { name: string; arguments: string } }[]
  toolCallId?: string
  activityType?: string
  error?: string
}

/** The status of a tool call: its arguments are `streaming` in, it was `called`, then it is `done` (has a result). */
export type ToolCallStatus = 'streaming' | 'called' | 'done'

export type AgentItem =
  | { kind: 'text'; id: string; role: 'user' | 'assistant' | 'system' | 'developer'; text: string; streaming: boolean }
  | { kind: 'tool'; id: string; name: string; args: string; status: ToolCallStatus; parentMessageId?: string; result?: string; error?: string }
  | { kind: 'activity'; id: string; activityType: string; content: unknown }
  | { kind: 'reasoning'; id: string; text: string; streaming: boolean }

export interface AgentStep {
  name: string
  status: 'running' | 'done'
}

export interface AgentView {
  /** Everything shown, in the order it arrived. */
  items: AgentItem[]
  /** A run is in progress. */
  running: boolean
  /** The steps of the current or last run (STEP_STARTED, STEP_FINISHED). */
  steps: AgentStep[]
  /** The shared state (STATE_SNAPSHOT, STATE_DELTA). */
  state: unknown
  /** Why the last run failed. */
  error?: { message: string; code?: string }
  threadId?: string
  runId?: string
}

/** Actions from the page, beside the agent's events. */
export type LocalAction =
  | { type: 'local/user'; id: string; text: string }
  | { type: 'local/tool-result'; id: string; toolCallId: string; content: string }
  | { type: 'local/run-started' }
  | { type: 'local/stopped' }
  | { type: 'local/failed'; message: string }

export const emptyView: AgentView = { items: [], running: false, steps: [], state: undefined }

const textRoles = new Set(['user', 'assistant', 'system', 'developer'])

/** The text of a message's content: a string, or the text parts of a list of parts. */
export function contentText(content: unknown): string {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) return content.map((p) => (p && typeof p === 'object' && 'text' in p ? String((p as { text: unknown }).text) : '')).join('')
  return content === undefined || content === null ? '' : JSON.stringify(content)
}

/** The view of a list of messages, such as a MESSAGES_SNAPSHOT or the history an agent starts with. */
export function itemsFromMessages(messages: readonly AgentMessage[]): AgentItem[] {
  const items: AgentItem[] = []
  const tools = new Map<string, Extract<AgentItem, { kind: 'tool' }>>()
  for (const m of messages) {
    if (textRoles.has(m.role)) {
      const text = contentText(m.content)
      if (text) items.push({ kind: 'text', id: m.id, role: m.role as 'user', text, streaming: false })
      for (const call of m.toolCalls ?? []) {
        const item = { kind: 'tool' as const, id: call.id, name: call.function.name, args: call.function.arguments, status: 'called' as ToolCallStatus, parentMessageId: m.id }
        tools.set(call.id, item)
        items.push(item)
      }
    } else if (m.role === 'tool' && m.toolCallId) {
      const call = tools.get(m.toolCallId)
      if (call) {
        call.status = 'done'
        call.result = contentText(m.content)
        call.error = m.error
      }
    } else if (m.role === 'activity') {
      items.push({ kind: 'activity', id: m.id, activityType: m.activityType ?? '', content: m.content })
    } else if (m.role === 'reasoning') {
      items.push({ kind: 'reasoning', id: m.id, text: contentText(m.content), streaming: false })
    }
  }
  return items
}

/** Changes the item with `id` (of `kind`), or adds the one `create` returns. */
function upsert<K extends AgentItem['kind']>(items: AgentItem[], kind: K, id: string, change: (item: Extract<AgentItem, { kind: K }>) => Extract<AgentItem, { kind: K }>, create?: () => Extract<AgentItem, { kind: K }>): AgentItem[] {
  const i = items.findIndex((it) => it.kind === kind && it.id === id)
  if (i >= 0) return items.map((it, j) => (j === i ? change(it as Extract<AgentItem, { kind: K }>) : it))
  return create ? [...items, change(create())] : items
}

/** Ends everything still streaming, at the end of a run. */
function settle(items: AgentItem[]): AgentItem[] {
  return items.map((it) => {
    if ((it.kind === 'text' || it.kind === 'reasoning') && it.streaming) return { ...it, streaming: false }
    if (it.kind === 'tool' && it.status === 'streaming') return { ...it, status: 'called' as const }
    return it
  })
}

const asRole = (role: unknown): 'user' | 'assistant' | 'system' | 'developer' => (textRoles.has(String(role)) ? (role as 'user') : 'assistant')

/** The next view after one AG-UI event or page action. Unknown events leave it as it was. */
export function agentReducer(view: AgentView, event: AgentEvent | LocalAction): AgentView {
  const e = event as AgentEvent
  switch (e.type) {
    case 'RUN_STARTED':
      return { ...view, running: true, error: undefined, steps: [], threadId: e.threadId, runId: e.runId }
    case 'RUN_FINISHED':
      return { ...view, running: false, items: settle(view.items), steps: view.steps.map((s) => ({ ...s, status: 'done' })) }
    case 'RUN_ERROR':
      return { ...view, running: false, items: settle(view.items), error: { message: String(e.message ?? 'The run failed'), code: e.code } }

    case 'STEP_STARTED':
      return { ...view, steps: [...view.steps, { name: String(e.stepName), status: 'running' }] }
    case 'STEP_FINISHED': {
      const i = view.steps.findLastIndex((s) => s.name === e.stepName && s.status === 'running')
      return i < 0 ? view : { ...view, steps: view.steps.map((s, j) => (j === i ? { ...s, status: 'done' } : s)) }
    }

    case 'TEXT_MESSAGE_START':
      return { ...view, items: upsert(view.items, 'text', e.messageId, (m) => m, () => ({ kind: 'text', id: e.messageId, role: asRole(e.role), text: '', streaming: true })) }
    case 'TEXT_MESSAGE_CONTENT':
    case 'TEXT_MESSAGE_CHUNK': {
      if (!e.messageId) return view
      const delta = typeof e.delta === 'string' ? e.delta : ''
      return { ...view, items: upsert(view.items, 'text', e.messageId, (m) => ({ ...m, text: m.text + delta }), () => ({ kind: 'text', id: e.messageId, role: asRole(e.role), text: '', streaming: true })) }
    }
    case 'TEXT_MESSAGE_END':
      return { ...view, items: upsert(view.items, 'text', e.messageId, (m) => ({ ...m, streaming: false })) }

    case 'TOOL_CALL_START':
      return { ...view, items: upsert(view.items, 'tool', e.toolCallId, (t) => t, () => ({ kind: 'tool', id: e.toolCallId, name: String(e.toolCallName), args: '', status: 'streaming', parentMessageId: e.parentMessageId })) }
    case 'TOOL_CALL_ARGS':
    case 'TOOL_CALL_CHUNK': {
      if (!e.toolCallId) return view
      const delta = typeof e.delta === 'string' ? e.delta : ''
      return { ...view, items: upsert(view.items, 'tool', e.toolCallId, (t) => ({ ...t, args: t.args + delta }), () => ({ kind: 'tool', id: e.toolCallId, name: String(e.toolCallName ?? ''), args: '', status: 'streaming', parentMessageId: e.parentMessageId })) }
    }
    case 'TOOL_CALL_END':
      return { ...view, items: upsert(view.items, 'tool', e.toolCallId, (t) => ({ ...t, status: t.status === 'done' ? 'done' : 'called' })) }
    case 'TOOL_CALL_RESULT':
      return { ...view, items: upsert(view.items, 'tool', e.toolCallId, (t) => ({ ...t, status: 'done', result: contentText(e.content) })) }

    case 'REASONING_MESSAGE_START':
      return { ...view, items: upsert(view.items, 'reasoning', e.messageId, (r) => r, () => ({ kind: 'reasoning', id: e.messageId, text: '', streaming: true })) }
    case 'REASONING_MESSAGE_CONTENT':
    case 'REASONING_MESSAGE_CHUNK': {
      if (!e.messageId) return view
      const delta = typeof e.delta === 'string' ? e.delta : ''
      // An empty chunk closes the message
      if (e.type === 'REASONING_MESSAGE_CHUNK' && delta === '') return { ...view, items: upsert(view.items, 'reasoning', e.messageId, (r) => ({ ...r, streaming: false })) }
      return { ...view, items: upsert(view.items, 'reasoning', e.messageId, (r) => ({ ...r, text: r.text + delta }), () => ({ kind: 'reasoning', id: e.messageId, text: '', streaming: true })) }
    }
    case 'REASONING_MESSAGE_END':
      return { ...view, items: upsert(view.items, 'reasoning', e.messageId, (r) => ({ ...r, streaming: false })) }

    case 'ACTIVITY_SNAPSHOT':
      return {
        ...view,
        items: upsert(
          view.items,
          'activity',
          e.messageId,
          (a) => (e.replace === false && a.content !== undefined ? a : { ...a, activityType: String(e.activityType), content: e.content }),
          () => ({ kind: 'activity', id: e.messageId, activityType: String(e.activityType), content: undefined }),
        ),
      }
    case 'ACTIVITY_DELTA':
      return { ...view, items: upsert(view.items, 'activity', e.messageId, (a) => ({ ...a, content: applyPatch(a.content, (e.patch ?? []) as PatchOperation[]) })) }

    case 'STATE_SNAPSHOT':
      return { ...view, state: e.snapshot }
    case 'STATE_DELTA':
      return { ...view, state: applyPatch(view.state, (e.delta ?? []) as PatchOperation[]) }

    case 'MESSAGES_SNAPSHOT': {
      // Activities are never sent to the agent, so a snapshot does not hold them: keep the ones already shown
      const items = itemsFromMessages(e.messages ?? [])
      const kept = view.items.filter((it) => it.kind === 'activity' && !items.some((x) => x.id === it.id))
      return { ...view, items: [...items, ...kept] }
    }

    case 'local/user':
      return { ...view, error: undefined, items: [...view.items, { kind: 'text', id: e.id, role: 'user', text: e.text, streaming: false }] }
    case 'local/tool-result':
      return { ...view, items: upsert(view.items, 'tool', e.toolCallId, (t) => ({ ...t, status: 'done', result: e.content })) }
    case 'local/run-started':
      return { ...view, running: true, error: undefined }
    case 'local/stopped':
      return { ...view, running: false, items: settle(view.items) }
    case 'local/failed':
      return { ...view, running: false, items: settle(view.items), error: { message: e.message } }
    default:
      return view
  }
}
