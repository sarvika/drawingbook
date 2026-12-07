# Agents: AG-UI

How an agent that speaks the AG-UI protocol is connected to the page, and how it shows Drawing Book components in its replies. Defined in the separate entry `drawingbook-react/ag-ui` (`src/ag-ui.ts`, with the parts in `src/ag-ui/`).

## Setup

AG-UI is an open protocol between an agent and the app a person uses: the agent sends a stream of events (text, tool calls, activities, state), and the app sends messages and the tools it offers. The entry takes an agent from `@ag-ui/client`; it needs nothing else from the AG-UI packages at run time.

```sh
npm install @ag-ui/client
```

```tsx
import { HttpAgent } from '@ag-ui/client'
import { AgentChat } from 'drawingbook-react/ag-ui'

const agent = new HttpAgent({ url: '/api/agent' })

<AgentChat agent={agent} className="h-[36rem]" suggestions={['Top orders this week', 'Revenue by region']} />
```

`AgentChat` fills the height it is given. It is built from the general parts ([feeds.md](feeds.md)): a `FollowScroll` of `Entry`s, replies in `Markdown`, and a `SubmitField` whose button stops the run while it is in progress.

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

| Tool | Draws | Kind |
|---|---|---|
| `show_stats` | `StatCells`: two to eight figures | Shows |
| `show_bars` | `BarList`: a ranked list of values | Shows |
| `show_table` | `Table`: rows of records | Shows |
| `show_fields` | `Card` and `FieldList`: one record, with a status `Badge` | Shows |
| `show_people` | `PersonList` | Shows |
| `show_notice` | `Notice`: a warning, an error, a success or a tip | Shows |
| `show_progress` | `Progress`: how far toward a goal | Shows |
| `show_links` | `LinkList`: related records or sources | Shows |
| `ask_options` | `OptionGroup`: a question with two to six answers | Asks |
| `confirm_action` | `ConfirmInline`: confirm or cancel an action | Asks |

- **While arguments arrive,** they are read as far as they go (`parsePartialJson`), so a table gains rows and a list gains items as the model writes them. A tool that asks shows a placeholder until its arguments are complete.
- **Checking:** complete arguments are checked against the tool's schema (`checkSchema`). Arguments that do not fit, or a component that fails to draw, show as a failed step with the reason, and the rest of the conversation carries on.
- **Tools that show something** get the result "Shown to the person." when the run ends, and the agent continues, so it can write about what it showed. At most five runs in a row start this way (`maxAutoRuns`).
- **Tools that ask** wait for the person. The answer goes back as the tool result (`{"values": [...], "note": "..."}` or `{"confirmed": true}`), and the agent continues. Once answered, the component locks and shows the answer, also when the conversation is loaded again.

An app adds its own tools with `defineTool`:

```tsx
import { AgentChat, defaultCatalog, defineTool } from 'drawingbook-react/ag-ui'

const showOrder = defineTool<{ id: string }>({
  name: 'show_order',
  description: 'Shows one order by its number, with its lines and status.',
  parameters: { type: 'object', properties: { id: { type: 'string', description: 'The order number.' } }, required: ['id'] },
  render: (args) => (args.id ? <OrderCard id={args.id} /> : null),
})

<AgentChat agent={agent} catalog={[...defaultCatalog, showOrder]} />
```

`render` gets the arguments and a context: `partial` (arguments still arriving), `result` (the answer already sent, for a tool that asks) and `respond` (sends the answer). Set `interactive: true` on a tool that asks. Write the description for the model: what the tool shows, when to use it and, for a tool that asks, what the result looks like.

## Activities

An activity is structured progress the agent sends for the person only; it is never sent back to the agent. The renderer is chosen by `activityType`:

| Type | Content | Draws |
|---|---|---|
| `PLAN` | `{ title?, steps: [{ label, status, detail? }] }` | `StepList` |
| `SEARCH` | `{ query, status?, results?: [{ title, url, snippet? }] }` | One step, with the results in a `LinkList` under it |

Another type is shown as its JSON. Add renderers with `activities={{ ...defaultActivities, IMPORT: (content) => <ImportProgress content={content} /> }}`.

## Building another layout

`AgentChat` is one arrangement. For another one, such as a conversation in a `SidePanel` or answers placed in a dashboard, use the hook and the parts:

```tsx
const { view, send, stop, retry, respond } = useAgent(agent, { catalog, context: [{ description: 'Current page', value: 'Orders' }] })
```

- `view.items` is the conversation in order: text, tool calls, activities and reasoning.
- `view.running`, `view.steps`, `view.state` and `view.error` describe the run.
- `ToolCallView` draws one tool call through the catalog.

`agentReducer` is the pure function behind the hook: it turns AG-UI events into the view, so a recorded run or a test can be replayed without an agent.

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
