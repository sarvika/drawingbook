// The components an agent can show, as AG-UI tools. Each entry is a tool definition (name, description, JSON Schema
// parameters) that goes to the agent in RunAgentInput.tools, and a render function that draws a call to it.
import type { ReactNode } from 'react'
import { BarList, Card, Badge, Notice, PersonList, Progress, StatCells, Table, Td, Tr, type Tone } from '../components/ui'
import { OptionGroup, type OptionGroupAnswer } from '../components/Choices'
import { ConfirmInline } from '../components/Confirm'
import { FieldList, LinkList } from '../components/Details'
import type { JsonSchema } from './schema'

export interface ToolRenderContext {
  /** The arguments are still arriving: fields may be missing or cut short. */
  partial: boolean
  /** The answer already sent back to the agent, for an interactive tool (parsed from JSON when it is JSON). */
  result?: unknown
  /** Sends the answer of an interactive tool back to the agent, which then continues. */
  respond: (result: unknown) => void
}

export interface CatalogEntry<A = Record<string, unknown>> {
  /** The tool name the agent calls. */
  name: string
  /** What the tool shows and when to use it, written for the model. */
  description: string
  /** The arguments, as a JSON Schema object. */
  parameters: JsonSchema
  /** Draws a call. While `partial`, any field may be missing; an interactive tool is not drawn until its arguments are complete. */
  render: (args: Partial<A>, context: ToolRenderContext) => ReactNode
  /**
   * The tool asks the person something: the agent waits for `respond`. Other tools only show something; once a run
   * ends with such calls, they get the result "Shown" and the agent continues.
   */
  interactive?: boolean
}

/** A catalog entry with its argument type, for an app's own tools. */
export function defineTool<A>(entry: CatalogEntry<A>): CatalogEntry {
  return entry as unknown as CatalogEntry
}

/** The AG-UI tool definitions of a catalog, for RunAgentInput.tools. */
export function catalogTools(catalog: readonly CatalogEntry[]): { name: string; description: string; parameters: JsonSchema }[] {
  return catalog.map(({ name, description, parameters }) => ({ name, description, parameters }))
}

const str = (description: string): JsonSchema => ({ type: 'string', description })
const title = str('A short heading in sentence case. Leave it out when the text before it already says what this is.')

/** Wraps a part in a card with an optional title. */
function Panel({ title: heading, children, flush = false }: { title?: string; children: ReactNode; flush?: boolean }) {
  return (
    <Card title={heading} flush={flush} bodyClassName={heading ? 'px-5 pb-5 pt-2' : 'p-5'} className="shadow-none ring-1 ring-line">
      {children}
    </Card>
  )
}

type StatTone = 'good' | 'warn' | 'bad'

interface StatsArgs {
  title: string
  items: { label: string; value: string | number; unit?: string; note?: string; tone?: StatTone }[]
}

interface BarsArgs {
  title: string
  unit: string
  items: { name: string; value: number }[]
}

interface TableArgs {
  title: string
  columns: { label: string; align?: 'left' | 'right' }[]
  rows: (string | number | null)[][]
}

interface FieldsArgs {
  title: string
  status: { label: string; tone?: Tone }
  fields: { label: string; value: string | number | null; wide?: boolean }[]
  columns: 1 | 2 | 3
}

interface PeopleArgs {
  title: string
  people: { name: string }[]
}

interface NoticeArgs {
  tone: 'info' | 'warn' | 'ok' | 'bad'
  title: string
  text: string
}

interface ProgressArgs {
  label: string
  value: number
  valueText: string
  note: string
}

interface LinksArgs {
  title: string
  numbered: boolean
  links: { title: string; url: string; snippet?: string }[]
}

interface OptionsArgs {
  question: string
  options: { value: string; label: string; description?: string }[]
  multiple: boolean
  note: string
}

interface ConfirmArgs {
  title: string
  message: string
  confirmLabel: string
  danger: boolean
}

const list = <T,>(v: T[] | undefined): T[] => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : [])

export const showStats = defineTool<StatsArgs>({
  name: 'show_stats',
  description: 'Shows two to eight key figures side by side, such as totals or counts for a period. Use it for a few headline numbers; use show_table for many rows.',
  parameters: {
    type: 'object',
    properties: {
      title,
      items: {
        type: 'array',
        minItems: 1,
        maxItems: 8,
        items: {
          type: 'object',
          properties: {
            label: str('What the figure is, for example "Revenue".'),
            value: { type: ['string', 'number'], description: 'The figure, formatted for reading, for example "$12.4k" or 128.' },
            unit: str('A unit after the value, for example "%" or "tasks".'),
            note: str('A short line under the figure, for example "Up 4% on last month".'),
            tone: { type: 'string', enum: ['good', 'warn', 'bad'], description: 'Colors the note when the figure is good or bad news.' },
          },
          required: ['label', 'value'],
        },
      },
    },
    required: ['items'],
  },
  render: (a) => {
    const items = list(a.items)
    return (
      <Panel title={a.title}>
        <StatCells columns={items.length >= 4 ? 4 : items.length === 3 ? 3 : 2} items={items.map((it, i) => ({ key: String(i), label: it.label ?? '', value: it.value ?? '', unit: it.unit, note: it.note, tone: it.tone }))} />
      </Panel>
    )
  },
})

export const showBars = defineTool<BarsArgs>({
  name: 'show_bars',
  description: 'Shows a ranked list of named values as horizontal bars, such as revenue by region or tasks by team. Up to 12 items, largest first.',
  parameters: {
    type: 'object',
    properties: {
      title,
      unit: str('A unit after each value, for example "%" or "orders".'),
      items: { type: 'array', minItems: 1, maxItems: 12, items: { type: 'object', properties: { name: str('The name of the item.'), value: { type: 'number', description: 'The value.' } }, required: ['name', 'value'] } },
    },
    required: ['items'],
  },
  render: (a) => {
    const items = list(a.items).filter((it) => typeof it.value === 'number')
    const total = items.reduce((sum, it) => sum + it.value, 0)
    return (
      <Panel title={a.title}>
        <BarList items={items.map((it, i) => ({ key: String(i), name: it.name, value: it.value }))} total={total} unit={a.unit} />
      </Panel>
    )
  },
})

export const showTable = defineTool<TableArgs>({
  name: 'show_table',
  description: 'Shows rows of records as a table with up to 8 columns, such as a list of orders. Values are shown as given; format numbers and dates for reading first.',
  parameters: {
    type: 'object',
    properties: {
      title,
      columns: {
        type: 'array',
        minItems: 1,
        maxItems: 8,
        items: { type: 'object', properties: { label: str('The column heading.'), align: { type: 'string', enum: ['left', 'right'], description: 'Right for numbers and amounts.' } }, required: ['label'] },
      },
      rows: { type: 'array', items: { type: 'array', items: { type: ['string', 'number', 'null'] } }, description: 'One array per row, with one value per column in column order.' },
    },
    required: ['columns', 'rows'],
  },
  render: (a) => {
    const columns = list(a.columns)
    return (
      <Panel title={a.title} flush>
        <Table columns={columns.map((c) => ({ label: c.label, align: c.align }))} minWidth={columns.length > 4 ? columns.length * 110 : 0}>
          {list(a.rows).map((row, r) => (
            <Tr key={r}>
              {columns.map((c, i) => <Td key={i} className={c.align === 'right' ? 'text-right' : undefined}>{Array.isArray(row) ? (row[i] ?? '—') : ''}</Td>)}
            </Tr>
          ))}
        </Table>
      </Panel>
    )
  },
})

export const showFields = defineTool<FieldsArgs>({
  name: 'show_fields',
  description: 'Shows one record as label and value pairs, such as the details of an order or a person. Use show_table for several records.',
  parameters: {
    type: 'object',
    properties: {
      title: str('The record\'s name, for example "Order 1042".'),
      status: { type: 'object', properties: { label: str('The status, for example "Paid".'), tone: { type: 'string', enum: ['gray', 'green', 'red', 'amber', 'indigo'] } }, required: ['label'] },
      fields: {
        type: 'array',
        minItems: 1,
        items: { type: 'object', properties: { label: str('The field name.'), value: { type: ['string', 'number', 'null'] }, wide: { type: 'boolean', description: 'True for a long value such as a description.' } }, required: ['label', 'value'] },
      },
      columns: { type: 'integer', enum: [1, 2, 3] },
    },
    required: ['title', 'fields'],
  },
  render: (a) => (
    <Card title={a.title} actions={a.status?.label ? <Badge tone={a.status.tone ?? 'gray'}>{a.status.label}</Badge> : undefined} bodyClassName="px-5 pb-5 pt-2" className="shadow-none ring-1 ring-line">
      <FieldList columns={a.columns ?? 2} items={list(a.fields).map((f, i) => ({ key: String(i), label: f.label ?? '', value: f.value, wide: f.wide }))} />
    </Card>
  ),
})

export const showPeople = defineTool<PeopleArgs>({
  name: 'show_people',
  description: 'Shows a few people by name, such as the members of a team or the people on a record.',
  parameters: { type: 'object', properties: { title, people: { type: 'array', minItems: 1, items: { type: 'object', properties: { name: str('The person\'s full name.') }, required: ['name'] } } }, required: ['people'] },
  render: (a) => (
    <Panel title={a.title}>
      <PersonList people={list(a.people).filter((p) => p.name).map((p) => ({ name: p.name }))} />
    </Panel>
  ),
})

export const showNotice = defineTool<NoticeArgs>({
  name: 'show_notice',
  description: 'Shows a short message that stands out: a warning, an error, a success or a tip. One or two sentences.',
  parameters: { type: 'object', properties: { tone: { type: 'string', enum: ['info', 'warn', 'ok', 'bad'] }, title: str('A few words that sum it up.'), text: str('The message.') }, required: ['tone', 'text'] },
  render: (a) => <Notice tone={a.tone ?? 'info'} variant="soft" title={a.title}>{a.text}</Notice>,
})

export const showProgress = defineTool<ProgressArgs>({
  name: 'show_progress',
  description: 'Shows how far something has got toward a goal, as a bar, such as a sales target or a share of tasks done.',
  parameters: {
    type: 'object',
    properties: {
      label: str('What is measured.'),
      value: { type: 'number', minimum: 0, maximum: 1, description: 'The share done, from 0 to 1.' },
      valueText: str('The value for reading, for example "72% of $50k".'),
      note: str('A short line under the bar.'),
    },
    required: ['label', 'value'],
  },
  render: (a) => (
    <Panel>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium text-ink">{a.label}</span>
          {a.valueText && <span className="tabular text-muted">{a.valueText}</span>}
        </div>
        <Progress value={typeof a.value === 'number' ? a.value : 0} label={a.label} valueText={a.valueText} />
        {a.note && <span className="text-xs text-subtle">{a.note}</span>}
      </div>
    </Panel>
  ),
})

export const showLinks = defineTool<LinksArgs>({
  name: 'show_links',
  description: 'Shows a list of links with where each goes, such as related records or the sources of an answer. Set numbered when the text cites them as [1], [2].',
  parameters: {
    type: 'object',
    properties: {
      title,
      numbered: { type: 'boolean' },
      links: { type: 'array', minItems: 1, items: { type: 'object', properties: { title: str('The link text.'), url: str('An https address, or a path in the app starting with /.'), snippet: str('A line from the page.') }, required: ['title', 'url'] } },
    },
    required: ['links'],
  },
  render: (a) => (
    <Panel title={a.title}>
      <LinkList numbered={a.numbered} items={list(a.links).filter((l) => l.url && /^(https?:\/\/|\/)/.test(l.url)).map((l, i) => ({ key: String(i), title: l.title ?? l.url, href: l.url, snippet: l.snippet }))} />
    </Panel>
  ),
})

/** Reads a stored answer back. */
const answerOf = (result: unknown): OptionGroupAnswer | undefined => (result && typeof result === 'object' && Array.isArray((result as OptionGroupAnswer).values) ? (result as OptionGroupAnswer) : undefined)

export const askOptions = defineTool<OptionsArgs>({
  name: 'ask_options',
  description: 'Asks the person to choose between two to six options and waits for the answer. Use it when the next step depends on a choice only they can make. The result is {"values": [chosen values], "note": "their note"}.',
  interactive: true,
  parameters: {
    type: 'object',
    properties: {
      question: str('The question, in one sentence.'),
      options: {
        type: 'array',
        minItems: 2,
        maxItems: 6,
        items: { type: 'object', properties: { value: str('A short id for the option.'), label: str('The option, in a few words.'), description: str('What choosing it means, in one line.') }, required: ['value', 'label'] },
      },
      multiple: { type: 'boolean', description: 'True when several options can be chosen.' },
      note: str('Adds a text field with this label for a reason or detail, for example "Anything else?".'),
    },
    required: ['question', 'options'],
  },
  render: (a, ctx) => {
    const answer = answerOf(ctx.result)
    return (
      <Panel>
        <OptionGroup
          label={a.question ?? ''}
          options={list(a.options).filter((o) => o.value).map((o) => ({ value: o.value, label: o.label ?? o.value, description: o.description }))}
          multiple={a.multiple}
          note={a.note}
          readOnly={!!answer}
          value={answer?.values}
          onSubmit={(next) => ctx.respond(next)}
        />
      </Panel>
    )
  },
})

export const confirmAction = defineTool<ConfirmArgs>({
  name: 'confirm_action',
  description: 'Asks the person to confirm an action before it is taken, and waits for the answer. Use it before changing or removing records. The result is {"confirmed": true} or {"confirmed": false}.',
  interactive: true,
  parameters: {
    type: 'object',
    properties: {
      title: str('The question, for example "Archive 3 orders?".'),
      message: str('What will happen, in one or two sentences.'),
      confirmLabel: str('The confirming button, a verb, for example "Archive".'),
      danger: { type: 'boolean', description: 'True when the action removes or cannot be undone.' },
    },
    required: ['title', 'message', 'confirmLabel'],
  },
  render: (a, ctx) => {
    const r = ctx.result as { confirmed?: boolean } | undefined
    const answer = r && typeof r.confirmed === 'boolean' ? (r.confirmed ? 'confirmed' : 'canceled') : undefined
    return (
      <ConfirmInline
        title={a.title ?? ''}
        message={a.message ?? ''}
        confirmLabel={a.confirmLabel ?? 'Confirm'}
        tone={a.danger ? 'danger' : 'default'}
        answer={answer}
        onConfirm={() => ctx.respond({ confirmed: true })}
        onCancel={() => ctx.respond({ confirmed: false })}
      />
    )
  },
})

/** The components an agent can show by default. Add an app's own entries with `[...defaultCatalog, myTool]`. */
export const defaultCatalog: readonly CatalogEntry[] = [showStats, showBars, showTable, showFields, showPeople, showNotice, showProgress, showLinks, askOptions, confirmAction]
