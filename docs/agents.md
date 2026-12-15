# Agents: AG-UI

How an agent that speaks the AG-UI protocol is connected to the page, and how it shows Drawing Book components in its replies. Defined in the separate entry `@sarvika/drawingbook/ag-ui` (`src/ag-ui.ts`, with the parts in `src/ag-ui/`).

## Usage

`AgentChat` is a conversation with an AG-UI agent whose replies can include Drawing Book components: figures, tables, records, notices and questions. `useAgent` and the parts behind it build other layouts.

### When to use

- Use `AgentChat` when a person asks an agent about the app's data and the answers are best shown as figures, tables or records rather than text alone.
- Use `useAgent` with `ToolCallView` instead when the conversation needs another layout, such as one answer in a card on a dashboard.
- Use a `FollowScroll` of `Entry`s with a `SubmitField` ([feeds.md](feeds.md)) instead when the messages come from people or from a backend that does not speak AG-UI.

### Do

- Create one agent per conversation outside the component, so its messages survive renders and a closed panel.
- Give `AgentChat` a height: `flex-1` in a flex column, or a fixed height such as `h-[36rem]`.
- Offer two to four `suggestions` that match what the page shows, written as the person would ask them.
- Pass `context` with what the person is looking at, such as the current page or the selected record.
- Offer only the catalog tools the page needs.

### Don't

- Don't create a new agent on every render; each new agent starts an empty conversation.
- Don't move the field above the conversation; keep it at the bottom with the newest content next to it.
- Don't draw the agent's answers with your own markup when a catalog tool shows the same data.
- Don't show two conversations side by side; key one `AgentChat` by the chosen conversation and switch with a list, `Tabs` or a `Select`.

## Setup

AG-UI is an open protocol between an agent and the app a person uses: the agent sends a stream of events (text, tool calls, activities, state), and the app sends messages and the tools it offers. The entry takes an agent from `@ag-ui/client`; it needs nothing else from the AG-UI packages at run time.

```sh
npm install @ag-ui/client
```

```tsx
import { HttpAgent } from '@ag-ui/client'
import { Surface } from '@sarvika/drawingbook'
import { AgentChat } from '@sarvika/drawingbook/ag-ui'

// One agent for the page; it keeps the conversation between renders
const agent = new HttpAgent({ url: '/api/agent' })

export function Assistant() {
  return (
    <Surface height="36rem">
      <AgentChat agent={agent} grow suggestions={['Top orders this week', 'Revenue by region']} />
    </Surface>
  )
}
```

`AgentChat` fills the height it is given: with `grow` it takes the free height of the flex column around it, such as a `Surface` with a `height` ([grid.md](grid.md#surface)). It is built from the general parts ([feeds.md](feeds.md)): a `FollowScroll` of `Entry`s, replies in `Markdown`, and a `SubmitField` whose button stops the run while it is in progress.

## How a reply is drawn

| AG-UI events | Shown as |
|---|---|
| `TEXT_MESSAGE_*` | The person's messages on the right, in a soft indigo box; the agent's as `Markdown`, with a caret while it streams and a copy button once done |
| `TOOL_CALL_*` for a catalog tool | The tool's component, filled in as its arguments arrive (see Catalog) |
| `TOOL_CALL_*` for another tool | A `StepList` step with the tool's name; it opens to show the arguments and the result |
| `ACTIVITY_SNAPSHOT`, `ACTIVITY_DELTA` | The renderer for its `activityType` (see Activities); deltas are applied as JSON Patch |
| `REASONING_*` | "Thinking", open while it streams, then folded into "Thought" (`Disclosure`) |
| `STEP_STARTED` | While nothing else is streaming: `Dots` with the step's name |
| `RUN_ERROR`, a failed request | A red notice with the message and Try again |
| `MESSAGES_SNAPSHOT` | Replaces the conversation; activities already shown are kept |
| `STATE_SNAPSHOT`, `STATE_DELTA` | Kept in `view.state` for the app; not drawn |

Chunk events (`TEXT_MESSAGE_CHUNK`, `TOOL_CALL_CHUNK`, `REASONING_MESSAGE_CHUNK`) are read like their start, content and end events.

## Catalog

The catalog is the list of components the agent can show. Each entry is an AG-UI tool definition (a name, a description written for the model, and JSON Schema parameters) and a function that draws a call to it. The tools go to the agent with every run (`RunAgentInput.tools`). When the model calls one, the page draws the component.

The default catalog has 21 tools, in five groups.

**Figures**

| Tool | Draws | Use it for |
|---|---|---|
| `show_stats` | `StatCells`: two to eight figures | A few headline numbers |
| `show_trend` | `Stat` cards with `StatArea`, `StatColumns` or `StatSegments` | One to four figures with their change and recent values |
| `show_bars` | `BarList` | A ranked list of values |
| `show_comparison` | `Table` with the change of each row, colored | Two periods or groups side by side |
| `show_goals` | One `Progress` bar per item, with an expected-pace mark | Several goals at once |
| `show_progress` | `Progress` | One goal |

**Records**

| Tool | Draws | Use it for |
|---|---|---|
| `show_table` | `Table` | Many records, compared by column |
| `show_list` | Rows with a title, a line under it, a value, a status `Badge` and a link | A few records, or when a table would be too wide |
| `show_fields` | `Card` and `FieldList`, with a status `Badge` | One record |
| `show_people` | `Person` rows with roles, or a `PersonList` | Members of a team, people on a record |
| `show_timeline` | `Entry` per event | A record's history, recent changes |
| `show_checklist` | `StepList` | Tasks or steps with a status each |
| `show_tags` | `Tag` | Projects, categories, accounts |
| `show_links` | `LinkList` | Related pages, the sources of an answer |

**Messages**

| Tool | Draws | Use it for |
|---|---|---|
| `show_notice` | `Notice` | A warning, an error, a success or a tip |
| `show_empty` | `Empty`, compact | Nothing found, or nothing left to do |

**Next steps**

| Tool | Draws | Use it for |
|---|---|---|
| `show_actions` | `ButtonLink`s, at most one primary | Pages where the person can go on |
| `suggest_replies` | `ChipGroup` | Follow-up questions the person sends with one click |

**Questions** (the agent waits for the answer)

| Tool | Draws | Result |
|---|---|---|
| `ask_options` | `OptionGroup`: two to six answers | `{"values": [...], "note": "..."}` |
| `ask_form` | `Field`s with `Input`, `Textarea`, `Select`, `DateInput` and `TimeInput` | `{"values": {"<name>": value}}` |
| `confirm_action` | `ConfirmInline` | `{"confirmed": true}` or `{"confirmed": false}` |

- **While arguments arrive,** they are read as far as they go (`parsePartialJson`), so a table gains rows and a list gains items as the model writes them. A tool that asks shows a placeholder until its arguments are complete.
- **Checking:** complete arguments are checked against the tool's schema (`checkSchema`). Arguments that do not fit, or a component that fails to draw, show as a failed step with the reason, and the rest of the conversation carries on.
- **Tools that show something** get the result "Shown to the person." when the run ends, and the agent continues, so it can write about what it showed. At most five runs in a row start this way (`maxAutoRuns`).
- **Tools that ask** wait for the person. The answer goes back as the tool result, and the agent continues. Once answered, the component locks and shows the answer, also when the conversation is loaded again. When the person writes a message instead of answering, the question gets the result "The person did not answer and wrote a new message instead." and locks, since the agent needs a result for every call.
- **Suggested replies** send a message as the person. They disappear once the person writes.
- **Links** in `show_list`, `show_links` and `show_actions` are drawn only for paths in the app (starting with `/`) and https addresses; https links open in a new tab.
- **Examples:** every entry has an `example`, sample arguments that fit its schema. They are not sent to the agent; they are for galleries, docs and tests.

Each tool is also exported by itself (`showTrend`, `askForm` and so on), so an app can offer only the ones it needs: `catalog={[showStats, showTable, askOptions]}`. A shorter list is cheaper to send and leaves the model fewer to choose between.

An app adds its own tools with `defineTool`:

```tsx
import { AgentChat, defaultCatalog, defineTool } from '@sarvika/drawingbook/ag-ui'

const showOrder = defineTool<{ id: string }>({
  name: 'show_order',
  description: 'Shows one order by its number, with its lines and status.',
  parameters: { type: 'object', properties: { id: { type: 'string', description: 'The order number.' } }, required: ['id'] },
  // args.id is missing while the arguments are still arriving
  render: (args) => (args.id ? <OrderCard id={args.id} /> : null),
})

export function Assistant() {
  return <AgentChat agent={agent} catalog={[...defaultCatalog, showOrder]} />
}
```

`render` gets the arguments and a context: `partial` (arguments still arriving), `result` (the answer already sent, for a tool that asks), `respond` (sends the answer), `send` (sends a message as the person) and `stale` (the person has written since the call). Set `interactive: true` on a tool that asks. Write the description for the model: what the tool shows, when to use it and, for a tool that asks, what the result looks like.

### When to use

- Use a catalog tool when the agent should show data as a component, such as a table of orders or a revenue trend, or ask the person a question with fixed answers.
- Use an activity instead for progress the person follows but the agent does not need back, such as a plan or a search.
- Use plain text in the reply instead for an explanation or a short answer that needs no structure.

### Do

- Write each description for the model: what the tool shows, when to use it and, for a tool that asks, the shape of the result.
- Set `interactive: true` on a tool that asks, and send the answer with `respond`.
- Draw partial arguments: check each field before using it, and return `null` until the component has what it needs.
- Give every entry an `example` that fits its schema, for galleries, docs and tests.
- Lock a question once `result` is set, and show the answer in it.

### Don't

- Don't send the whole default catalog when the page needs a few tools; pass only those, such as `[showStats, showTable, askOptions]`.
- Don't write loose schemas; strict parameters let `checkSchema` reject arguments that do not fit.
- Don't give links that are not app paths (starting with `/`) or https addresses; they are not drawn.
- Don't put more than one primary action in `show_actions`.

## Activities

An activity is structured progress the agent sends for the person only; it is never sent back to the agent. The renderer is chosen by `activityType`:

| Type | Content | Draws |
|---|---|---|
| `PLAN` | `{ title?, steps: [{ label, status, detail? }] }` | `StepList` |
| `SEARCH` | `{ query, status?, results?: [{ title, url, snippet? }] }` | One step, with the results in a `LinkList` under it |

Another type is shown as its JSON. Add renderers with `activities={{ ...defaultActivities, IMPORT: (content) => <ImportProgress content={content} /> }}`.

### When to use

- Use an activity for progress the agent reports while it works, such as the steps of a plan or a search and its results.
- Use a catalog tool instead when the agent needs a result back, or when the content is part of the answer.
- Use `STATE_SNAPSHOT` and `STATE_DELTA` instead for data the app reads from `view.state` and does not draw.

### Do

- Send `ACTIVITY_DELTA` patches as steps change, so the same `StepList` updates in place.
- Use the step statuses the renderers know: `pending`, `running`, `done`, `error` and `skipped`.
- Spread `defaultActivities` when adding a renderer, so `PLAN` and `SEARCH` still draw.
- Write a renderer that accepts partial content, since deltas can arrive before every field is set.

### Don't

- Don't expect the agent to see an activity; it is never sent back.
- Don't send an `activityType` that has no renderer; it shows as raw JSON.
- Don't use a plan to report what is already shown as a tool call step; each tool call has its own step.

## Building another layout

`AgentChat` is one arrangement. For another one, such as a conversation in a `SidePanel` or answers placed in a dashboard, use the hook and the parts:

```tsx
const { view, send, stop, retry, respond } = useAgent(agent, { catalog, context: [{ description: 'Current page', value: 'Orders' }] })
```

- `view.items` is the conversation in order: text, tool calls, activities and reasoning.
- `view.running`, `view.steps`, `view.state` and `view.error` describe the run.
- `ToolCallView` draws one tool call through the catalog.

`agentReducer` is the pure function behind the hook: it turns AG-UI events into the view, so a recorded run or a test can be replayed without an agent.

### When to use

- Use `useAgent` and the parts when the conversation sits somewhere `AgentChat` does not fit, such as one answer in a dashboard card.
- Use `AgentChat` instead for a full conversation, in the page, an inline `SidePanel` or a sheet ([Layouts](#layouts)).
- Use `agentReducer` by itself to replay a recorded run in a test or a gallery, with no agent.

### Do

- Draw tool calls with `ToolCallView`, so they go through the catalog and its schema checks.
- Disable sending while `view.running` is true, and offer a stop button that calls `stop`.
- Show `view.error` with a way to call `retry`.
- Keep the field at the bottom and the newest content next to it.

### Don't

- Don't parse AG-UI events yourself; read `view.items` and `view.steps`.
- Don't leave out `send` and `stale` on `ToolCallView` when the catalog has suggested replies; without `send` the replies do nothing, and without `stale` they stay after the person writes.
- Don't drop the conversation's `log` role and the authors' names when you draw the items yourself.

## Layouts

Where a conversation sits depends on how the page is used.

| Layout | Built from | Use it when |
|---|---|---|
| Full width | `AgentChat` in the page's content area | The conversation is the page, such as an assistant page in the side menu |
| Beside a list | `AgentChat` in an inline `SidePanel` (`flush` inside a fixed-height column) | Questions are about what the page shows; the list stays usable next to the answers |
| In a sheet | `AgentChat` in a `SidePanel` with `mode="sheet"`, opened from a button | Narrow screens, or pages without room for a column |
| One answer in a card | `useAgent`, a `SubmitField`, and the items after the last question drawn with `Markdown` and `ToolCallView` | A dashboard or a record page where only the latest answer matters; plans and reasoning are left out |
| A list of conversations | One agent per conversation, started with its earlier messages (`initialMessages`), and `AgentChat` keyed by the chosen one. The list is a side column of titles and dates, `Tabs` for a few open ones, or a `Select` in the header of a narrow panel | People come back to earlier conversations |

- `AgentChat` takes the height of its parent: in a flex column give it `flex-1`, elsewhere a height (`h-[36rem]`).
- Each agent keeps its own messages, so switching conversations, or closing and opening a panel, keeps what was said. A new agent starts an empty conversation.
- Keep the field at the bottom and the newest content next to it in every layout, so the eye does not travel between the question and the answer.

## Accessibility

- The conversation is a named `log`. A reply is `aria-busy` while it streams, so a screen reader reads it once it is complete.
- The person's messages and the agent's are each an `article` named by their author.
- Components drawn by tools keep their own behavior: tables have headings, the question is a `fieldset` and the confirmation a named region.
- Stop is a real button that replaces Send while a run is in progress.

## Why this design

- AG-UI carries the events and leaves the UI to the app. Rendering tool calls with the app's own components keeps every reply in the design system, with no generated markup and no frames.
- Tool definitions are the format every model already uses to choose actions. A small catalog with clear descriptions and strict schemas is easier for a model to use correctly than a general UI language.
- Drawing partial arguments lets a long table or list appear as it is written, which keeps the wait short. Questions wait for complete arguments, so a person never answers half a question.
- Keeping the adapter free of run-time AG-UI imports means it works with any agent built on `@ag-ui/client`, and the main entry stays free of it.

## Sources

- [AG-UI events](https://docs.ag-ui.com/concepts/events)
- [AG-UI tools](https://docs.ag-ui.com/concepts/tools)
- [AG-UI messages](https://docs.ag-ui.com/concepts/messages)
- [AG-UI generative UI specs](https://docs.ag-ui.com/concepts/generative-ui-specs)
- [JSON Patch (RFC 6902)](https://www.rfc-editor.org/rfc/rfc6902)
- [JSON Schema](https://json-schema.org/understanding-json-schema/)
