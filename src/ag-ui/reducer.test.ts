import { describe, expect, it } from 'vitest'
import { agentReducer, emptyView, itemsFromMessages, type AgentEvent, type AgentView } from './reducer'

const play = (events: AgentEvent[], from: AgentView = emptyView) => events.reduce(agentReducer, from)

describe('agentReducer', () => {
  it('builds a streamed text message', () => {
    const view = play([
      { type: 'RUN_STARTED', threadId: 't', runId: 'r' },
      { type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' },
      { type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Revenue is ' },
      { type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'up.' },
    ])
    expect(view.running).toBe(true)
    expect(view.items).toEqual([{ kind: 'text', id: 'm1', role: 'assistant', text: 'Revenue is up.', streaming: true }])
    const done = play([{ type: 'TEXT_MESSAGE_END', messageId: 'm1' }, { type: 'RUN_FINISHED', threadId: 't', runId: 'r' }], view)
    expect(done.running).toBe(false)
    expect(done.items[0]).toMatchObject({ streaming: false })
  })

  it('reads chunk events', () => {
    const view = play([
      { type: 'TEXT_MESSAGE_CHUNK', messageId: 'm1', role: 'assistant', delta: 'Hi' },
      { type: 'TEXT_MESSAGE_CHUNK', messageId: 'm1', delta: ' there' },
      { type: 'TOOL_CALL_CHUNK', toolCallId: 'c1', toolCallName: 'show_notice', delta: '{"tone":' },
      { type: 'TOOL_CALL_CHUNK', toolCallId: 'c1', delta: '"ok"}' },
    ])
    expect(view.items).toMatchObject([{ kind: 'text', text: 'Hi there' }, { kind: 'tool', name: 'show_notice', args: '{"tone":"ok"}' }])
  })

  it('follows a tool call from start to result', () => {
    let view = play([
      { type: 'TOOL_CALL_START', toolCallId: 'c1', toolCallName: 'lookup_orders', parentMessageId: 'm1' },
      { type: 'TOOL_CALL_ARGS', toolCallId: 'c1', delta: '{"status":' },
      { type: 'TOOL_CALL_ARGS', toolCallId: 'c1', delta: '"open"}' },
    ])
    expect(view.items[0]).toMatchObject({ status: 'streaming', args: '{"status":"open"}' })
    view = play([{ type: 'TOOL_CALL_END', toolCallId: 'c1' }], view)
    expect(view.items[0]).toMatchObject({ status: 'called' })
    view = play([{ type: 'TOOL_CALL_RESULT', messageId: 'r1', toolCallId: 'c1', content: '12 orders' }], view)
    expect(view.items[0]).toMatchObject({ status: 'done', result: '12 orders' })
  })

  it('applies activity snapshots and deltas', () => {
    const view = play([
      { type: 'ACTIVITY_SNAPSHOT', messageId: 'a1', activityType: 'PLAN', content: { steps: [{ label: 'Read', status: 'running' }] } },
      { type: 'ACTIVITY_DELTA', messageId: 'a1', activityType: 'PLAN', patch: [{ op: 'replace', path: '/steps/0/status', value: 'done' }] },
    ])
    expect(view.items).toEqual([{ kind: 'activity', id: 'a1', activityType: 'PLAN', content: { steps: [{ label: 'Read', status: 'done' }] } }])
  })

  it('keeps an activity when a snapshot says not to replace it', () => {
    const view = play([
      { type: 'ACTIVITY_SNAPSHOT', messageId: 'a1', activityType: 'PLAN', content: { n: 1 } },
      { type: 'ACTIVITY_SNAPSHOT', messageId: 'a1', activityType: 'PLAN', content: { n: 2 }, replace: false },
    ])
    expect(view.items[0]).toMatchObject({ content: { n: 1 } })
  })

  it('records reasoning, steps, state and errors', () => {
    const view = play([
      { type: 'RUN_STARTED', threadId: 't', runId: 'r' },
      { type: 'STEP_STARTED', stepName: 'search' },
      { type: 'REASONING_MESSAGE_START', messageId: 'th', role: 'reasoning' },
      { type: 'REASONING_MESSAGE_CONTENT', messageId: 'th', delta: 'Checking orders' },
      { type: 'STATE_SNAPSHOT', snapshot: { count: 1 } },
      { type: 'STATE_DELTA', delta: [{ op: 'replace', path: '/count', value: 2 }] },
      { type: 'STEP_FINISHED', stepName: 'search' },
      { type: 'RUN_ERROR', message: 'Timed out' },
    ])
    expect(view.items).toEqual([{ kind: 'reasoning', id: 'th', text: 'Checking orders', streaming: false }])
    expect(view.steps).toEqual([{ name: 'search', status: 'done' }])
    expect(view.state).toEqual({ count: 2 })
    expect(view.error).toEqual({ message: 'Timed out', code: undefined })
    expect(view.running).toBe(false)
  })

  it('rebuilds the view from a messages snapshot', () => {
    const view = play([{
      type: 'MESSAGES_SNAPSHOT',
      messages: [
        { id: 'u1', role: 'user', content: 'Top orders?' },
        { id: 'a1', role: 'assistant', content: '', toolCalls: [{ id: 'c1', type: 'function', function: { name: 'show_table', arguments: '{}' } }] },
        { id: 't1', role: 'tool', toolCallId: 'c1', content: 'Shown' },
      ],
    }])
    expect(view.items).toEqual([
      { kind: 'text', id: 'u1', role: 'user', text: 'Top orders?', streaming: false },
      { kind: 'tool', id: 'c1', name: 'show_table', args: '{}', status: 'done', parentMessageId: 'a1', result: 'Shown', error: undefined },
    ])
  })

  it('reads text parts of a message', () => {
    expect(itemsFromMessages([{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'Hello' }] }])[0]).toMatchObject({ text: 'Hello' })
  })

  it('ignores events it does not know', () => {
    expect(agentReducer(emptyView, { type: 'CUSTOM', name: 'x', value: 1 })).toBe(emptyView)
  })
})
