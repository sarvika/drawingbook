import { AbstractAgent, type BaseEvent, type RunAgentInput } from '@ag-ui/client'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Observable } from 'rxjs'
import { describe, expect, it } from 'vitest'
import { AgentChat } from './AgentChat'

/** An agent that answers each run with the next script, given the run's input. */
class ScriptedAgent extends AbstractAgent {
  inputs: RunAgentInput[] = []
  constructor(private scripts: ((input: RunAgentInput) => BaseEvent[])[]) {
    super()
  }
  run(input: RunAgentInput): Observable<BaseEvent> {
    this.inputs.push(input)
    const script = this.scripts.shift() ?? (() => [])
    const base = { threadId: input.threadId, runId: input.runId }
    return new Observable<BaseEvent>((sub) => {
      sub.next({ type: 'RUN_STARTED', ...base } as BaseEvent)
      for (const e of script(input)) sub.next(e)
      sub.next({ type: 'RUN_FINISHED', ...base } as BaseEvent)
      sub.complete()
    })
  }
}

const text = (id: string, delta: string) => [
  { type: 'TEXT_MESSAGE_START', messageId: id, role: 'assistant' },
  { type: 'TEXT_MESSAGE_CONTENT', messageId: id, delta },
  { type: 'TEXT_MESSAGE_END', messageId: id },
] as BaseEvent[]

const call = (id: string, name: string, args: object) => [
  { type: 'TOOL_CALL_START', toolCallId: id, toolCallName: name, parentMessageId: `p-${id}` },
  { type: 'TOOL_CALL_ARGS', toolCallId: id, delta: JSON.stringify(args) },
  { type: 'TOOL_CALL_END', toolCallId: id },
] as BaseEvent[]

const send = (message: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: message } })
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Message' }), { key: 'Enter' })
}

describe('AgentChat', () => {
  it('sends the catalog as tools and shows the reply', async () => {
    const agent = new ScriptedAgent([() => text('m1', 'Revenue is **up** 4%.')])
    render(<AgentChat agent={agent} />)
    await act(async () => send('How is revenue?'))
    expect(await screen.findByText('up')).toBeInTheDocument()
    expect(screen.getByText('How is revenue?')).toBeInTheDocument()
    expect(agent.inputs[0]!.tools.map((t) => t.name)).toContain('show_table')
    expect(agent.inputs[0]!.messages.at(-1)).toMatchObject({ role: 'user', content: 'How is revenue?' })
  })

  it('draws a display tool and lets the agent go on', async () => {
    const agent = new ScriptedAgent([
      () => call('c1', 'show_stats', { title: 'This month', items: [{ label: 'Orders', value: 128 }] }),
      (input) => {
        expect(input.messages.at(-1)).toMatchObject({ role: 'tool', toolCallId: 'c1' })
        return text('m2', 'Orders are steady.')
      },
    ])
    render(<AgentChat agent={agent} />)
    await act(async () => send('Show this month'))
    expect(await screen.findByText('This month')).toBeInTheDocument()
    expect(await screen.findByText('Orders are steady.')).toBeInTheDocument()
    expect(agent.inputs).toHaveLength(2)
  })

  it('waits for the answer to a question, then sends it back', async () => {
    const agent = new ScriptedAgent([
      () => call('c1', 'ask_options', { question: 'Which region?', options: [{ value: 'north', label: 'North' }, { value: 'south', label: 'South' }] }),
      (input) => {
        expect(JSON.parse(String(input.messages.at(-1)!.content))).toEqual({ values: ['south'] })
        return text('m2', 'South it is.')
      },
    ])
    render(<AgentChat agent={agent} />)
    await act(async () => send('Compare regions'))
    fireEvent.click(await screen.findByRole('radio', { name: 'South' }))
    expect(agent.inputs).toHaveLength(1)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Submit' })))
    expect(await screen.findByText('South it is.')).toBeInTheDocument()
  })

  it('closes a question the person passed over, and locks it', async () => {
    const agent = new ScriptedAgent([
      () => call('c1', 'ask_options', { question: 'Which region?', options: [{ value: 'north', label: 'North' }, { value: 'south', label: 'South' }] }),
      (input) => {
        expect(input.messages.at(-2)).toMatchObject({ role: 'tool', toolCallId: 'c1', content: expect.stringContaining('did not answer') })
        expect(input.messages.at(-1)).toMatchObject({ role: 'user', content: 'Never mind' })
        return text('m2', 'Okay.')
      },
    ])
    render(<AgentChat agent={agent} />)
    await act(async () => send('Compare regions'))
    await screen.findByRole('radio', { name: 'North' })
    await act(async () => send('Never mind'))
    expect(await screen.findByText('Okay.')).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'North' })).toBeNull()
    expect(screen.getByText('No answer')).toBeInTheDocument()
  })

  it('sends a suggested reply as the person, and hides the suggestions after', async () => {
    const agent = new ScriptedAgent([
      () => [...text('m1', 'Done.'), ...call('c1', 'suggest_replies', { replies: ['Show unpaid orders'] })],
      () => [],
      (input) => {
        expect(input.messages.at(-1)).toMatchObject({ role: 'user', content: 'Show unpaid orders' })
        return text('m2', 'Two are unpaid.')
      },
    ])
    render(<AgentChat agent={agent} />)
    await act(async () => send('Summary'))
    const chip = await screen.findByRole('button', { name: 'Show unpaid orders' })
    await waitFor(() => expect(agent.inputs).toHaveLength(2))
    await act(async () => fireEvent.click(chip))
    expect(await screen.findByText('Two are unpaid.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show unpaid orders' })).toBeNull()
  })

  it('shows a call to an unknown tool as a step, and arguments that do not fit as an error', async () => {
    const agent = new ScriptedAgent([
      () => [
        ...call('c1', 'lookup_orders', { status: 'open' }),
        { type: 'TOOL_CALL_RESULT', messageId: 'r1', toolCallId: 'c1', content: '12 orders' } as BaseEvent,
        ...call('c2', 'ask_options', { question: 'Pick' }),
      ],
    ])
    render(<AgentChat agent={agent} />)
    await act(async () => send('Find open orders'))
    expect(await screen.findByText('lookup_orders')).toBeInTheDocument()
    expect(screen.getByText(/Could not show this: arguments.options: missing/)).toBeInTheDocument()
  })

  it('shows a failed run with a retry', async () => {
    class FailingAgent extends ScriptedAgent {
      override run(input: RunAgentInput): Observable<BaseEvent> {
        this.inputs.push(input)
        return new Observable<BaseEvent>((sub) => {
          sub.next({ type: 'RUN_STARTED', threadId: input.threadId, runId: input.runId } as BaseEvent)
          sub.next({ type: 'RUN_ERROR', message: 'The model is busy' } as BaseEvent)
          sub.complete()
        })
      }
    }
    const agent = new FailingAgent([])
    render(<AgentChat agent={agent} />)
    await act(async () => send('Hello'))
    expect(await screen.findByText('The model is busy')).toBeInTheDocument()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Try again' })))
    await waitFor(() => expect(agent.inputs).toHaveLength(2))
  })

  it('offers suggestions while empty', async () => {
    const agent = new ScriptedAgent([() => text('m1', 'Here are the top orders.')])
    render(<AgentChat agent={agent} suggestions={['Top orders this week']} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Top orders this week' })))
    expect(await screen.findByText('Here are the top orders.')).toBeInTheDocument()
    expect(screen.queryByRole('toolbar', { name: 'Suggested questions' })).toBeNull()
  })
})
