import { useCallback, useEffect, useReducer, useRef } from 'react'
import { agentReducer, emptyView, itemsFromMessages, type AgentEvent, type AgentMessage, type AgentView } from './reducer'
import { catalogTools, defaultCatalog, type CatalogEntry } from './catalog'

/**
 * What the hook needs of an agent. `AbstractAgent` from `@ag-ui/client` (and so `HttpAgent` and the framework agents
 * built on it) has all of it.
 */
export interface AgentLike {
  messages: AgentMessage[]
  subscribe(subscriber: { onEvent?: (params: { event: AgentEvent }) => void }): { unsubscribe: () => void }
  addMessage(message: AgentMessage): void
  runAgent(parameters?: { tools?: unknown[]; context?: { description: string; value: string }[]; forwardedProps?: unknown }): Promise<unknown>
  abortRun(): void
}

export interface UseAgentOptions {
  /** The components the agent can show. Defaults to `defaultCatalog`. */
  catalog?: readonly CatalogEntry[]
  /** Context sent with every run, such as the page the person is on. */
  context?: { description: string; value: string }[]
  /** Passed through to the agent with every run. */
  forwardedProps?: unknown
  /** How many runs in a row may start on their own after the agent showed something; a guard against loops. */
  maxAutoRuns?: number
}

export interface UseAgent {
  view: AgentView
  /**
   * Sends the person's message and starts a run. Ignored while a run is in progress. A question still open gets a
   * result saying the person passed over it, since the agent needs a result for every call.
   */
  send: (text: string) => void
  /** Stops the run in progress. */
  stop: () => void
  /** Runs again with the same messages, after a failed run. */
  retry: () => void
  /** Sends the answer to an interactive tool call; once no question is left open, the agent continues. */
  respond: (toolCallId: string, result: unknown) => void
}

/** The text sent back to the agent for a call that only showed something. */
const SHOWN = 'Shown to the person.'
/** The text sent back for a question the person passed over by writing a message instead. */
const PASSED = 'The person did not answer and wrote a new message instead.'

const newId = (): string => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)

/** Calls to catalog tools that have no result yet. */
function openCalls(messages: readonly AgentMessage[], catalog: readonly CatalogEntry[]): { id: string; entry: CatalogEntry }[] {
  const answered = new Set(messages.filter((m) => m.role === 'tool').map((m) => m.toolCallId))
  return messages
    .flatMap((m) => (m.role === 'assistant' ? (m.toolCalls ?? []) : []))
    .filter((c) => !answered.has(c.id))
    .flatMap((c) => {
      const entry = catalog.find((e) => e.name === c.function.name)
      return entry ? [{ id: c.id, entry }] : []
    })
}

/**
 * Connects an AG-UI agent to the page. It keeps a view of the conversation built from the agent's events
 * (`agentReducer`), sends the catalog's components as tools with every run, and answers the calls that only show
 * something, so the agent can go on. Calls that ask the person something wait for `respond`.
 */
export function useAgent(agent: AgentLike, options: UseAgentOptions = {}): UseAgent {
  const [view, dispatch] = useReducer(agentReducer, agent, (a): AgentView => ({ ...emptyView, items: itemsFromMessages(a.messages) }))
  const latest = useRef(options)
  latest.current = options
  const autoRuns = useRef(0)
  const stopped = useRef(false)
  const running = useRef(false)

  useEffect(() => {
    const sub = agent.subscribe({ onEvent: ({ event }) => dispatch(event) })
    return () => sub.unsubscribe()
  }, [agent])

  const run = useCallback(async (): Promise<void> => {
    const { catalog = defaultCatalog, context, forwardedProps, maxAutoRuns = 5 } = latest.current
    stopped.current = false
    running.current = true
    dispatch({ type: 'local/run-started' })
    try {
      await agent.runAgent({ tools: catalogTools(catalog), context, forwardedProps })
    } catch (error) {
      if (!stopped.current) dispatch({ type: 'local/failed', message: error instanceof Error ? error.message : String(error) })
      return
    } finally {
      running.current = false
    }
    if (stopped.current) return

    // Calls that only showed something get their result, and the agent goes on, unless a question is still open
    const open = openCalls(agent.messages, catalog)
    if (open.length === 0 || open.some((c) => c.entry.interactive)) {
      autoRuns.current = 0
      return
    }
    for (const c of open) agent.addMessage({ id: newId(), role: 'tool', toolCallId: c.id, content: SHOWN })
    if (autoRuns.current >= maxAutoRuns) return
    autoRuns.current++
    await run()
  }, [agent])

  const send = useCallback((text: string) => {
    if (running.current || !text.trim()) return
    // Every call needs a result before the next message: questions left open are closed as passed over
    const { catalog = defaultCatalog } = latest.current
    for (const c of openCalls(agent.messages, catalog)) {
      const id = newId()
      const content = c.entry.interactive ? PASSED : SHOWN
      agent.addMessage({ id, role: 'tool', toolCallId: c.id, content })
      dispatch({ type: 'local/tool-result', id, toolCallId: c.id, content })
    }
    const message = { id: newId(), role: 'user', content: text }
    agent.addMessage(message)
    dispatch({ type: 'local/user', id: message.id, text })
    autoRuns.current = 0
    void run()
  }, [agent, run])

  const respond = useCallback((toolCallId: string, result: unknown) => {
    const content = typeof result === 'string' ? result : JSON.stringify(result)
    const id = newId()
    agent.addMessage({ id, role: 'tool', toolCallId, content })
    dispatch({ type: 'local/tool-result', id, toolCallId, content })
    const { catalog = defaultCatalog } = latest.current
    const open = openCalls(agent.messages, catalog)
    if (open.some((c) => c.entry.interactive) || running.current) return
    for (const c of open) agent.addMessage({ id: newId(), role: 'tool', toolCallId: c.id, content: SHOWN })
    autoRuns.current = 0
    void run()
  }, [agent, run])

  const stop = useCallback(() => {
    stopped.current = true
    agent.abortRun()
    dispatch({ type: 'local/stopped' })
  }, [agent])

  const retry = useCallback(() => {
    if (!running.current) void run()
  }, [run])

  return { view, send, stop, retry, respond }
}
