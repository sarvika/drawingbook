// How AG-UI activity messages are drawn. An activity is structured progress the agent sends (ACTIVITY_SNAPSHOT and
// ACTIVITY_DELTA), named by its activityType; it is shown to the person and never sent back to the agent.
import type { ReactNode } from 'react'
import { StepList, type StepStatus } from '../components/StepList'
import { LinkList } from '../components/Details'

/** Draws the content of one activity type. The content may be partial while deltas arrive. */
export type ActivityRenderer = (content: unknown) => ReactNode

const statuses = new Set<StepStatus>(['pending', 'running', 'done', 'error', 'skipped'])
const statusOf = (v: unknown): StepStatus => (statuses.has(v as StepStatus) ? (v as StepStatus) : 'pending')
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/**
 * `PLAN`: `{ title?, steps: [{ label, status, detail? }] }`, a plan whose steps are ticked off, drawn as a `StepList`.
 * Status is one of pending, running, done, error, skipped.
 */
export const planActivity: ActivityRenderer = (content) => {
  const c = obj(content)
  const steps = arr(c.steps).map(obj)
  return (
    <StepList
      label={typeof c.title === 'string' ? c.title : 'Plan'}
      items={steps.map((s, i) => ({ key: String(i), label: String(s.label ?? ''), status: statusOf(s.status), detail: typeof s.detail === 'string' ? s.detail : undefined }))}
    />
  )
}

/**
 * `SEARCH`: `{ query, status, results?: [{ title, url, snippet? }] }`, a search with what it found, drawn as one step
 * with the results as a `LinkList` under it.
 */
export const searchActivity: ActivityRenderer = (content) => {
  const c = obj(content)
  const results = arr(c.results).map(obj).filter((r) => typeof r.url === 'string' && /^(https?:\/\/|\/)/.test(r.url))
  const status = statusOf(c.status ?? (results.length ? 'done' : 'running'))
  return (
    <StepList
      label="Search"
      items={[{
        key: 'search',
        label: `Search${typeof c.query === 'string' && c.query ? `: ${c.query}` : ''}`,
        status,
        detail: results.length ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : undefined,
        content: results.length ? <LinkList items={results.map((r, i) => ({ key: String(i), title: String(r.title ?? r.url), href: String(r.url), snippet: typeof r.snippet === 'string' ? r.snippet : undefined }))} /> : undefined,
        defaultOpen: false,
      }]}
    />
  )
}

/** The activity types drawn by default. Add an app's own with `{ ...defaultActivities, MY_TYPE: render }`. */
export const defaultActivities: Readonly<Record<string, ActivityRenderer>> = {
  PLAN: planActivity,
  SEARCH: searchActivity,
}
