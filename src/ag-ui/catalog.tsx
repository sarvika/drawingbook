// The components an agent can show, as AG-UI tools. Each entry is a tool definition (name, description, JSON Schema
// parameters) that goes to the agent in RunAgentInput.tools, and a render function that draws a call to it.
import { useState, type ReactNode } from 'react'
import { ArrowUpRight, SearchX } from 'lucide-react'
import { BarList, Button, ButtonLink, Card, Badge, Empty, Field, Input, Notice, Person, PersonList, Progress, Select, Stat, StatArea, StatCells, StatColumns, StatSegments, Table, Tag, Td, Textarea, Tr, cx, type Tone } from '../components/ui'
import { ChipGroup, OptionGroup, type OptionGroupAnswer } from '../components/Choices'
import { ConfirmInline } from '../components/Confirm'
import { DateInput } from '../components/DatePicker'
import { TimeInput } from '../components/TimePicker'
import { Entry } from '../components/Feed'
import { FieldList, LinkList } from '../components/Details'
import { StepList, type StepStatus } from '../components/StepList'
import { Link } from '../lib/routing'
import type { JsonSchema } from './schema'

export interface ToolRenderContext {
  /** The arguments are still arriving: fields may be missing or cut short. */
  partial: boolean
  /** The answer already sent back to the agent, for an interactive tool (parsed from JSON when it is JSON). */
  result?: unknown
  /** Sends the answer of an interactive tool back to the agent, which then continues. */
  respond: (result: unknown) => void
  /** Sends a message as the person, as if they had typed it. Ignored while a run is in progress. */
  send: (text: string) => void
  /** The person has written since this call, so a question or suggestion in it no longer applies. */
  stale: boolean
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
  /** Sample arguments, for documentation, galleries and tests. Not sent to the agent. */
  example?: Partial<A>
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
  people: { name: string; role?: string; detail?: string }[]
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
  example: { title: 'This week', items: [{ label: 'Orders', value: 128, note: 'Up 6% on last week', tone: 'good' }, { label: 'Revenue', value: '$41.9k' }, { label: 'Unpaid', value: 2, note: '$12.7k', tone: 'warn' }] },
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
  example: { title: 'Revenue by region', unit: '$', items: [{ name: 'North', value: 48200 }, { name: 'West', value: 40100 }, { name: 'South', value: 31750 }, { name: 'East', value: 22400 }] },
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
  example: { title: 'Largest orders', columns: [{ label: 'Order' }, { label: 'Customer' }, { label: 'Total', align: 'right' }], rows: [['1042', 'Northwind', '$12,400'], ['1039', 'Globex', '$9,860'], ['1047', 'Initech', '$7,215']] },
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
  example: { title: 'Order 1042', status: { label: 'Paid', tone: 'green' }, columns: 2, fields: [{ label: 'Customer', value: 'Northwind' }, { label: 'Total', value: '$12,400.00' }, { label: 'Owner', value: 'Grace Hopper' }, { label: 'Placed', value: 'Nov 4' }, { label: 'Note', value: 'Second shipment leaves on Thursday.', wide: true }] },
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
  description: 'Shows a few people, such as the members of a team or the people on a record. Give a role for each when it matters; without roles the names are shown in a compact list.',
  example: { title: 'Website team', people: [{ name: 'Grace Hopper', role: 'Team lead' }, { name: 'Alan Turing', role: 'Engineer' }, { name: 'Ada Lovelace', role: 'Designer', detail: 'On leave until Dec 12' }] },
  parameters: {
    type: 'object',
    properties: {
      title,
      people: {
        type: 'array',
        minItems: 1,
        maxItems: 20,
        items: { type: 'object', properties: { name: str('The person\'s full name.'), role: str('Their role or title, for example "Team lead".'), detail: str('A short note, for example "On leave until Dec 12".') }, required: ['name'] },
      },
    },
    required: ['people'],
  },
  render: (a) => {
    const people = list(a.people).filter((p) => p.name)
    return (
      <Panel title={a.title}>
        {people.some((p) => p.role || p.detail) ? (
          <ul className="flex flex-col gap-3">
            {people.map((p, i) => (
              <li key={i}>
                <Person name={p.name} sub={[p.role, p.detail].filter(Boolean).join(' · ') || undefined} />
              </li>
            ))}
          </ul>
        ) : (
          <PersonList people={people.map((p) => ({ name: p.name }))} />
        )}
      </Panel>
    )
  },
})

export const showNotice = defineTool<NoticeArgs>({
  name: 'show_notice',
  example: { tone: 'warn', title: 'Two orders are unpaid', text: 'Initech and Hooli are past their due date by more than a week.' },
  description: 'Shows a short message that stands out: a warning, an error, a success or a tip. One or two sentences.',
  parameters: { type: 'object', properties: { tone: { type: 'string', enum: ['info', 'warn', 'ok', 'bad'] }, title: str('A few words that sum it up.'), text: str('The message.') }, required: ['tone', 'text'] },
  render: (a) => <Notice tone={a.tone ?? 'info'} variant="soft" title={a.title}>{a.text}</Notice>,
})

export const showProgress = defineTool<ProgressArgs>({
  name: 'show_progress',
  example: { label: 'Quarterly target', value: 0.72, valueText: '$36k of $50k', note: 'Three weeks left in the quarter.' },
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
  example: { title: 'Sources', numbered: true, links: [{ title: 'Order 1042', url: '/orders/1042', snippet: 'Northwind, $12,400, paid on Nov 6.' }, { title: 'Shipping policy', url: 'https://example.com/shipping', snippet: 'Orders over $10k ship in two parts.' }] },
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
  example: { question: 'Which breakdown would help next?', options: [{ value: 'month', label: 'By month', description: 'Revenue of each region over three months' }, { value: 'team', label: 'By team', description: 'Which team closed the revenue' }] },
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
          readOnly={ctx.result !== undefined}
          value={ctx.result !== undefined ? (answer?.values ?? []) : undefined}
          onSubmit={(next) => ctx.respond(next)}
        />
      </Panel>
    )
  },
})

export const confirmAction = defineTool<ConfirmArgs>({
  name: 'confirm_action',
  example: { title: 'Archive 3 orders?', message: 'The orders move to the archive and leave this list. They can be restored for 30 days.', confirmLabel: 'Archive', danger: true },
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
    const answer = r === undefined ? undefined : r && typeof r === 'object' && r.confirmed === true ? 'confirmed' : 'canceled'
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

/* ---------- More figures ---------- */

/** An address the components may link to: https, or a path in the app. */
const safeUrl = (url: string | undefined): url is string => typeof url === 'string' && /^(https:\/\/|\/(?!\/))/.test(url)
const external = (url: string) => (url.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})
const numbers = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)) : [])

interface TrendArgs {
  title: string
  items: { label: string; value: string | number; unit?: string; note?: string; change?: string; down?: boolean; tone?: StatTone; series?: number[]; chart?: 'area' | 'columns'; done?: number; total?: number }[]
}

export const showTrend = defineTool<TrendArgs>({
  name: 'show_trend',
  description: 'Shows one to four figures as cards, each with how it changed and an optional small chart of recent values (a line or columns), or a count of parts done ("3 of 5"). Use it when the change over time matters; use show_stats for plain figures.',
  example: {
    title: 'Last 8 weeks',
    items: [
      { label: 'Revenue', value: '$41.9k', change: '+12% on last week', series: [28, 31, 30, 34, 33, 36, 37, 41.9] },
      { label: 'Orders', value: 128, change: '-3% on last week', down: true, chart: 'columns', series: [120, 131, 140, 126, 133, 138, 132, 128] },
      { label: 'Teams on target', value: '3 of 5', done: 3, total: 5, note: 'East and South are behind' },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      items: {
        type: 'array',
        minItems: 1,
        maxItems: 4,
        items: {
          type: 'object',
          properties: {
            label: str('What the figure is.'),
            value: { type: ['string', 'number'], description: 'The current figure, formatted for reading.' },
            unit: str('A unit after the value.'),
            note: str('A short line under the figure.'),
            change: str('The change, for example "+12% on last week".'),
            down: { type: 'boolean', description: 'True when the change is a fall; it is shown in red with a falling arrow.' },
            tone: { type: 'string', enum: ['good', 'warn', 'bad'], description: 'Colors the note.' },
            series: { type: 'array', items: { type: 'number' }, maxItems: 24, description: 'Recent values, oldest first, ending with the current one.' },
            chart: { type: 'string', enum: ['area', 'columns'], description: 'How the series is drawn: a line with a filled area (default) or columns.' },
            done: { type: 'integer', minimum: 0, description: 'With total: how many parts are done, drawn as segments.' },
            total: { type: 'integer', minimum: 1, maximum: 12, description: 'With done: how many parts there are.' },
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
      <section aria-label={a.title} className="flex flex-col gap-2">
        {a.title && <h3 className="text-sm font-semibold text-ink">{a.title}</h3>}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
          {items.map((it, i) => {
            const series = numbers(it.series)
            const columns = it.chart === 'columns'
            const segments = typeof it.total === 'number' && typeof it.done === 'number'
            return (
              <Stat
                key={i}
                label={it.label ?? ''}
                value={it.value ?? ''}
                unit={it.unit}
                note={it.note}
                tone={it.tone}
                delta={it.change}
                down={it.down}
                graph={segments ? <StatSegments total={Math.min(12, Math.max(1, it.total!))} done={Math.min(it.done!, it.total!)} /> : undefined}
                side={columns && series.length > 1 ? <StatColumns data={series} tone={it.down ? 'bad' : 'accent'} /> : undefined}
                bottom={!columns && !segments && series.length > 1 ? <StatArea data={series} tone={it.down ? 'bad' : 'accent'} /> : undefined}
                className="shadow-none"
              />
            )
          })}
        </div>
      </section>
    )
  },
})

interface GoalsArgs {
  title: string
  items: { label: string; value: number; valueText?: string; note?: string; state?: 'ok' | 'warn' | 'bad'; expected?: number }[]
}

export const showGoals = defineTool<GoalsArgs>({
  name: 'show_goals',
  description: 'Shows how far several things have got toward their goals, one bar each, such as each team toward its target. Use show_progress for a single goal.',
  example: {
    title: 'Targets this quarter',
    items: [
      { label: 'North', value: 0.92, valueText: '$48.2k of $52k', state: 'ok', expected: 0.75 },
      { label: 'West', value: 0.8, valueText: '$40.1k of $50k', expected: 0.75 },
      { label: 'East', value: 0.56, valueText: '$22.4k of $40k', state: 'warn', expected: 0.75, note: 'Behind the expected pace' },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      items: {
        type: 'array',
        minItems: 1,
        maxItems: 12,
        items: {
          type: 'object',
          properties: {
            label: str('What is measured.'),
            value: { type: 'number', minimum: 0, description: 'The share done, from 0 to 1 (above 1 when the goal is passed).' },
            valueText: str('The value for reading, for example "$36k of $50k".'),
            note: str('A short line under the bar.'),
            state: { type: 'string', enum: ['ok', 'warn', 'bad'], description: 'Colors the bar: on track, at risk or off track.' },
            expected: { type: 'number', minimum: 0, maximum: 1, description: 'Where the bar should be by now, from 0 to 1, drawn as a mark.' },
          },
          required: ['label', 'value'],
        },
      },
    },
    required: ['items'],
  },
  render: (a) => (
    <Panel title={a.title}>
      <ul className="flex flex-col gap-4">
        {list(a.items).map((it, i) => (
          <li key={i} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-ink">{it.label}</span>
              {it.valueText && <span className="tabular text-muted">{it.valueText}</span>}
            </div>
            <Progress value={typeof it.value === 'number' ? Math.min(1, it.value) : 0} state={it.state} marker={it.expected} label={it.label} valueText={it.valueText} />
            {it.note && <span className="text-xs text-subtle">{it.note}</span>}
          </li>
        ))}
      </ul>
    </Panel>
  ),
})

interface ComparisonArgs {
  title: string
  before: string
  after: string
  unit: string
  lowerIsBetter: boolean
  rows: { label: string; before: number; after: number; unit?: string }[]
}

const prefixUnits = new Set(['$', '€', '£', '¥', '₹'])
const withUnit = (n: number, unit: string | undefined) => {
  const text = n.toLocaleString(undefined, { maximumFractionDigits: 2 })
  if (!unit) return text
  return prefixUnits.has(unit) ? `${unit}${text}` : unit === '%' ? `${text}%` : `${text} ${unit}`
}

export const showComparison = defineTool<ComparisonArgs>({
  name: 'show_comparison',
  description: 'Compares figures between two periods or two groups, with the change of each, such as this month against last month. The change is computed and colored: a rise is good unless lowerIsBetter.',
  example: {
    title: 'November against October',
    before: 'Oct',
    after: 'Nov',
    unit: '$',
    rows: [
      { label: 'Revenue', before: 38400, after: 41900 },
      { label: 'Orders', before: 132, after: 128, unit: '' },
      { label: 'Refunds', before: 1200, after: 860 },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      before: str('The name of the first period or group, for example "Oct".'),
      after: str('The name of the second, for example "Nov".'),
      unit: str('A unit for every value: "$" and other currency signs go before the number, others after it. A row can set its own.'),
      lowerIsBetter: { type: 'boolean', description: 'True when a fall is good news for every row, such as costs or refunds.' },
      rows: {
        type: 'array',
        minItems: 1,
        maxItems: 12,
        items: { type: 'object', properties: { label: str('What the row measures.'), before: { type: 'number' }, after: { type: 'number' }, unit: str('A unit for this row only; an empty string for none.') }, required: ['label', 'before', 'after'] },
      },
    },
    required: ['before', 'after', 'rows'],
  },
  render: (a) => {
    const rows = list(a.rows).filter((r) => typeof r.before === 'number' && typeof r.after === 'number')
    return (
      <Panel title={a.title} flush>
        <Table columns={[{ label: '' }, { label: a.before ?? 'Before', align: 'right' }, { label: a.after ?? 'After', align: 'right' }, { label: 'Change', align: 'right' }]} minWidth={0}>
          {rows.map((r, i) => {
            const unit = r.unit ?? a.unit
            const change = r.before === 0 ? null : (r.after - r.before) / Math.abs(r.before)
            const good = change !== null && change !== 0 && (change > 0) !== !!a.lowerIsBetter
            return (
              <Tr key={i}>
                <Td className="font-medium text-ink">{r.label}</Td>
                <Td className="tabular text-right">{withUnit(r.before, unit)}</Td>
                <Td className="tabular text-right">{withUnit(r.after, unit)}</Td>
                <Td className={cx('tabular text-right font-medium', change === null || change === 0 ? 'text-subtle' : good ? 'text-ok' : 'text-bad')}>
                  {change === null ? '—' : `${change > 0 ? '+' : ''}${(change * 100).toFixed(Math.abs(change) < 0.1 ? 1 : 0)}%`}
                </Td>
              </Tr>
            )
          })}
        </Table>
      </Panel>
    )
  },
})

/* ---------- Lists ---------- */

interface ListArgs {
  title: string
  items: { title: string; subtitle?: string; value?: string; status?: { label: string; tone?: Tone }; url?: string }[]
}

export const showList = defineTool<ListArgs>({
  name: 'show_list',
  description: 'Shows a list of records, each on one row with a title, a line under it, a value and a status, and a link when the record has a page. Use it for a few records of mixed kinds or when a table would be too wide; use show_table to compare many columns.',
  example: {
    title: 'Needs a look',
    items: [
      { title: 'Order 1047', subtitle: 'Initech · due Nov 20', value: '$7,215', status: { label: 'Unpaid', tone: 'amber' }, url: '/orders/1047' },
      { title: 'Order 1051', subtitle: 'Hooli · due Nov 22', value: '$5,480', status: { label: 'Unpaid', tone: 'amber' }, url: '/orders/1051' },
      { title: 'Refund for 1029', subtitle: 'Umbrella · asked Nov 18', value: '$860', status: { label: 'Open', tone: 'indigo' } },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      items: {
        type: 'array',
        minItems: 1,
        maxItems: 20,
        items: {
          type: 'object',
          properties: {
            title: str('The record\'s name.'),
            subtitle: str('A short line under it, for example the customer and a date.'),
            value: str('A figure on the right, formatted for reading.'),
            status: { type: 'object', properties: { label: str('The status.'), tone: { type: 'string', enum: ['gray', 'green', 'red', 'amber', 'indigo'] } }, required: ['label'] },
            url: str('The record\'s page: a path in the app starting with /, or an https address.'),
          },
          required: ['title'],
        },
      },
    },
    required: ['items'],
  },
  render: (a) => (
    <Panel title={a.title} flush>
      <ul className="divide-y divide-line">
        {list(a.items).map((it, i) => (
          <li key={i} className="flex items-center gap-3 px-5 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              {safeUrl(it.url) ? (
                <Link to={it.url} {...external(it.url)} className="truncate text-sm font-medium text-ink no-underline hover:text-accent hover:underline">{it.title}</Link>
              ) : (
                <span className="truncate text-sm font-medium text-ink">{it.title}</span>
              )}
              {it.subtitle && <span className="truncate text-xs text-subtle">{it.subtitle}</span>}
            </div>
            {it.value && <span className="tabular flex-none text-sm text-ink-2">{it.value}</span>}
            {it.status?.label && <Badge tone={it.status.tone ?? 'gray'} size="sm" className="flex-none">{it.status.label}</Badge>}
          </li>
        ))}
      </ul>
    </Panel>
  ),
})

interface TimelineArgs {
  title: string
  events: { who?: string; when?: string; text: string }[]
}

export const showTimeline = defineTool<TimelineArgs>({
  name: 'show_timeline',
  description: 'Shows what happened, in order: the history of a record, recent changes or comments. Each event has who did it, when, and what happened, oldest first.',
  example: {
    title: 'History of order 1042',
    events: [
      { who: 'Grace Hopper', when: 'Nov 4', text: 'Created the order for Northwind.' },
      { who: 'Alan Turing', when: 'Nov 5', text: 'Split the shipment in two.' },
      { when: 'Nov 6', text: 'Payment of $12,400.00 received.' },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      events: {
        type: 'array',
        minItems: 1,
        maxItems: 30,
        items: { type: 'object', properties: { who: str('The person\'s full name; leave it out for something the app did.'), when: str('When, formatted for reading, for example "Nov 4" or "2:14 PM".'), text: str('What happened, in one or two sentences.') }, required: ['text'] },
      },
    },
    required: ['events'],
  },
  render: (a) => (
    <Panel title={a.title}>
      <div className="flex flex-col gap-4">
        {list(a.events).map((e, i) => (
          <Entry
            key={i}
            name={e.who}
            time={e.when}
            avatar={e.who ? undefined : <span className="mx-auto mt-1.5 block size-2.5 rounded-full bg-ink/20" />}
          >
            {e.text}
          </Entry>
        ))}
      </div>
    </Panel>
  ),
})

interface ChecklistArgs {
  title: string
  items: { label: string; status: StepStatus; detail?: string }[]
}

export const showChecklist = defineTool<ChecklistArgs>({
  name: 'show_checklist',
  description: 'Shows a list of tasks or steps with the status of each, such as what is left to set up or the state of a job. A call can be repeated with new statuses as work goes on.',
  example: {
    title: 'Setting up the team',
    items: [
      { label: 'Create the team', status: 'done' },
      { label: 'Invite 4 people', status: 'done', detail: '3 have joined' },
      { label: 'Set the quarterly target', status: 'running' },
      { label: 'Connect the billing account', status: 'pending' },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      items: {
        type: 'array',
        minItems: 1,
        maxItems: 20,
        items: { type: 'object', properties: { label: str('The task.'), status: { type: 'string', enum: ['pending', 'running', 'done', 'error', 'skipped'] }, detail: str('A short line under it: a count, or what went wrong.') }, required: ['label', 'status'] },
      },
    },
    required: ['items'],
  },
  render: (a) => (
    <Panel title={a.title}>
      <StepList label={a.title ?? 'Tasks'} items={list(a.items).map((it, i) => ({ key: String(i), label: it.label ?? '', status: it.status ?? 'pending', detail: it.detail }))} />
    </Panel>
  ),
})

interface TagsArgs {
  title: string
  tags: { name: string; code?: string; color?: string; detail?: string }[]
}

export const showTags = defineTool<TagsArgs>({
  name: 'show_tags',
  description: 'Shows named things with a color mark and an optional short code, such as projects, categories or accounts.',
  example: {
    title: 'Projects in this report',
    tags: [
      { name: 'Website redesign', code: 'WEB', color: '#6366f1' },
      { name: 'Data platform', code: 'DATA', color: '#0ea5e9', detail: 'Globex' },
      { name: 'Operations', code: 'OPS', color: '#f59e0b' },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      tags: {
        type: 'array',
        minItems: 1,
        maxItems: 24,
        items: { type: 'object', properties: { name: str('The name.'), code: str('A short code, for example "WEB".'), color: str('The record\'s color as #rrggbb, when it has one; other values are ignored.'), detail: str('A few words after the code.') }, required: ['name'] },
      },
    },
    required: ['tags'],
  },
  render: (a) => (
    <Panel title={a.title}>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {list(a.tags).filter((t) => t.name).map((t, i) => (
          <li key={i} className="min-w-0">
            <Tag name={t.name} code={t.code} detail={t.detail} color={t.color && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : null} />
          </li>
        ))}
      </ul>
    </Panel>
  ),
})

interface EmptyArgs {
  title: string
  text: string
  tone: 'accent' | 'ok' | 'gray'
}

export const showEmpty = defineTool<EmptyArgs>({
  name: 'show_empty',
  description: 'Shows that there is nothing to show, such as a search with no results or a list with nothing left to do, with what to try next. Use ok when nothing left is good news.',
  example: { title: 'No unpaid orders', text: 'Every order this month has been paid.', tone: 'ok' },
  parameters: {
    type: 'object',
    properties: {
      title: str('What is missing, for example "No orders match".'),
      text: str('Why, or what to try next, in one line.'),
      tone: { type: 'string', enum: ['accent', 'ok', 'gray'], description: 'ok for "all done", gray for a search that found nothing.' },
    },
    required: ['title'],
  },
  render: (a) => (
    <Panel>
      <Empty title={a.title ?? ''} tone={a.tone ?? 'gray'} icon={a.tone === 'ok' ? undefined : SearchX} compact>{a.text}</Empty>
    </Panel>
  ),
})

/* ---------- Actions ---------- */

interface ActionsArgs {
  actions: { label: string; url: string; primary?: boolean }[]
}

export const showActions = defineTool<ActionsArgs>({
  name: 'show_actions',
  description: 'Shows one to four buttons that open pages, such as the record discussed or a page where the person can act on it. At most one is primary. Links must be paths in the app (starting with /) or https addresses.',
  example: { actions: [{ label: 'Open order 1042', url: '/orders/1042', primary: true }, { label: 'All unpaid orders', url: '/orders?status=unpaid' }] },
  parameters: {
    type: 'object',
    properties: {
      actions: {
        type: 'array',
        minItems: 1,
        maxItems: 4,
        items: { type: 'object', properties: { label: str('What the button opens, starting with a verb, for example "Open order 1042".'), url: str('A path in the app starting with /, or an https address.'), primary: { type: 'boolean' } }, required: ['label', 'url'] },
      },
    },
    required: ['actions'],
  },
  render: (a) => (
    <div className="flex flex-wrap gap-2">
      {list(a.actions).filter((x) => x.label && safeUrl(x.url)).map((x, i) => (
        <ButtonLink key={i} to={x.url} {...external(x.url)} variant={x.primary ? 'primary' : 'secondary'} size="sm">
          {x.label}
          {x.url.startsWith('https://') && <ArrowUpRight className="size-3.5" aria-hidden />}
        </ButtonLink>
      ))}
    </div>
  ),
})

interface RepliesArgs {
  replies: string[]
}

export const suggestReplies = defineTool<RepliesArgs>({
  name: 'suggest_replies',
  description: 'Offers two to five short replies or follow-up questions the person can send with one click. Call it last, after the answer. They disappear once the person writes.',
  example: { replies: ['Show unpaid orders', 'Compare with last month', 'Who owns order 1042?'] },
  parameters: {
    type: 'object',
    properties: { replies: { type: 'array', minItems: 1, maxItems: 5, items: { type: 'string', maxLength: 80 }, description: 'Each reply as the person would write it.' } },
    required: ['replies'],
  },
  render: (a, ctx) => {
    const replies = list(a.replies).filter((r) => typeof r === 'string' && r.trim())
    if (ctx.stale || replies.length === 0) return null
    return <ChipGroup label="Suggested replies" items={replies.map((r) => ({ value: r, label: r }))} onPick={ctx.send} />
  },
})

/* ---------- Form ---------- */

interface FormField {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select'
  options?: string[]
  required?: boolean
  value?: string | number
  hint?: string
}

interface FormArgs {
  title: string
  fields: FormField[]
  submitLabel: string
}

type FormValues = Record<string, string | number | null>

const formAnswer = (result: unknown): FormValues | undefined => {
  const values = result && typeof result === 'object' ? (result as { values?: unknown }).values : undefined
  return values && typeof values === 'object' && !Array.isArray(values) ? (values as FormValues) : undefined
}

/** The form of `ask_form`: fills in, checks the required fields, then locks and shows what was sent. */
function AskForm({ title: heading, fields, submitLabel, result, respond }: { title?: string; fields: FormField[]; submitLabel: string; result: unknown; respond: (r: unknown) => void }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value === undefined ? '' : String(f.value)])))
  const [tried, setTried] = useState(false)
  const set = (name: string, v: string) => setValues((cur) => ({ ...cur, [name]: v }))
  const missing = (f: FormField) => f.required && !values[f.name]?.trim()

  if (result !== undefined) {
    const answer = formAnswer(result)
    return (
      <Panel title={heading}>
        {answer ? (
          <FieldList columns={fields.length > 3 ? 2 : 1} items={fields.map((f) => ({ key: f.name, label: f.label, value: answer[f.name] === '' ? null : answer[f.name], wide: f.type === 'textarea' }))} />
        ) : (
          <p className="text-sm text-subtle">Not sent</p>
        )}
      </Panel>
    )
  }

  const submit = () => {
    setTried(true)
    if (fields.some(missing)) return
    respond({ values: Object.fromEntries(fields.map((f) => [f.name, f.type === 'number' ? (values[f.name] === '' ? null : Number(values[f.name])) : values[f.name] ?? ''])) })
  }

  return (
    <Panel title={heading}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        noValidate
      >
        {fields.map((f) => {
          const error = tried && missing(f) ? `Enter ${f.label.toLowerCase()}` : undefined
          const common = { 'aria-invalid': error ? true : undefined, required: f.required }
          return (
            <Field key={f.name} label={f.label} hint={f.hint} error={error} optional={!f.required}>
              {f.type === 'textarea' ? (
                <Textarea autosize maxRows={6} rows={2} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} {...common} />
              ) : f.type === 'select' ? (
                <Select value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} placeholder="Choose" {...common}>
                  {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                </Select>
              ) : f.type === 'date' ? (
                <DateInput value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} {...common} />
              ) : f.type === 'time' ? (
                <TimeInput value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} {...common} />
              ) : (
                <Input type={f.type === 'number' ? 'number' : 'text'} inputMode={f.type === 'number' ? 'decimal' : undefined} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} {...common} />
              )}
            </Field>
          )
        })}
        <div>
          <Button type="submit" variant="primary">{submitLabel}</Button>
        </div>
      </form>
    </Panel>
  )
}

export const askForm = defineTool<FormArgs>({
  name: 'ask_form',
  description: 'Asks the person to fill in a short form of up to eight fields and waits for it, such as the details of a new record. Fill in the values you already know. The result is {"values": {"<field name>": value}}; numbers are numbers, dates are yyyy-MM-dd and times are HH:mm.',
  interactive: true,
  example: {
    title: 'New task',
    submitLabel: 'Create task',
    fields: [
      { name: 'title', label: 'Title', required: true, value: 'Follow up on order 1047' },
      { name: 'owner', label: 'Owner', type: 'select', options: ['Grace Hopper', 'Alan Turing', 'Ada Lovelace'], required: true },
      { name: 'due', label: 'Due date', type: 'date' },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  parameters: {
    type: 'object',
    properties: {
      title,
      fields: {
        type: 'array',
        minItems: 1,
        maxItems: 8,
        items: {
          type: 'object',
          properties: {
            name: str('The key of the value in the result.'),
            label: str('The field\'s label, in sentence case.'),
            type: { type: 'string', enum: ['text', 'textarea', 'number', 'date', 'time', 'select'], description: 'text (default), textarea for a longer text, number, date, time of day, or select with options.' },
            options: { type: 'array', items: { type: 'string' }, description: 'The choices of a select.' },
            required: { type: 'boolean' },
            value: { type: ['string', 'number'], description: 'A value to start with; a date as yyyy-MM-dd.' },
            hint: str('A short line under the field.'),
          },
          required: ['name', 'label'],
        },
      },
      submitLabel: str('The button, a verb, for example "Create task".'),
    },
    required: ['fields'],
  },
  render: (a, ctx) => <AskForm title={a.title} fields={list(a.fields).filter((f) => f.name && f.label)} submitLabel={a.submitLabel ?? 'Send'} result={ctx.result} respond={ctx.respond} />,
})

/** The components an agent can show by default. Add an app's own entries with `[...defaultCatalog, myTool]`. */
export const defaultCatalog: readonly CatalogEntry[] = [
  showStats,
  showTrend,
  showBars,
  showComparison,
  showGoals,
  showProgress,
  showTable,
  showList,
  showFields,
  showPeople,
  showTimeline,
  showChecklist,
  showTags,
  showLinks,
  showNotice,
  showEmpty,
  showActions,
  suggestReplies,
  askOptions,
  askForm,
  confirmAction,
]
