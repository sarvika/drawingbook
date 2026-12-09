# Step list

The steps of work that runs on its own, each with its status: an import, an export, a setup checklist, a task an assistant carries out. Defined in `src/components/StepList.tsx` (`StepList`). For the steps a person goes through in a form, use `Stepper` ([stepper.md](stepper.md)).

## Usage

```tsx
<StepList
  label="Import"
  items={[
    { key: 'read', label: 'Read file', status: 'done', detail: '1,204 rows' },
    { key: 'match', label: 'Match columns', status: 'running' },
    { key: 'save', label: 'Save records', status: 'pending' },
  ]}
/>
```

Each item has a `key`, a `label`, a `status`, an optional `detail` (a short line under the label) and optional `content` (more, behind a toggle). `defaultOpen` starts the content shown.

### When to use

- Use a step list to show the progress of work that runs on its own: an import, an export, a setup checklist, a task an assistant carries out.
- Use a `Stepper` instead for the steps a person goes through in a form or setup.
- Use a `Progress` bar instead when the work is one measured quantity with no named steps.

### Do

- Label each step with a short verb phrase ("Match columns", "Save records").
- Put a short result or count in `detail` ("1,204 rows"), and the reason in `detail` when a step fails.
- Put longer evidence in `content`: the input and output of a step, a log, the records it touched.
- Use `skipped` for a step that was not needed, so the list keeps the same length on every run.
- Call `announce` when a step finishes or fails if the change should be read out.

### Don't

- Don't use it for steps a person clicks between; it has no current-step state or navigation.
- Don't mark more than one step `running` unless the steps really run at once.
- Don't put long text in `detail`; move it to `content`.
- Don't remove a failed step from the list; show it as `error`.

## States

| Status | Icon | Label |
|---|---|---|
| `pending` | Dashed circle, `faint` | Muted |
| `running` | Turning accent ring | `ink` |
| `done` | Green circled check | `ink` |
| `error` | Red circled cross; `detail` in red | `ink` |
| `skipped` | Circled minus, `faint` | Muted |

A thin line joins each icon to the next. A step with `content` is a button with a chevron that turns when open, and the content slides open under it (`Collapse`): the input and output of a step, a log, the records it touched.

## Motion

The running ring turns once a second. Under reduced motion it stops and shows as a still ring with a lighter quarter. Opening a step slides its content in 200ms.

## Accessibility

- The list is an ordered list, named by `label`.
- Each step is read with its status in words ("Match columns, In progress"), so the icon is never the only cue.
- A step with content is a button with `aria-expanded`; closed content is `inert`.
- The list is not a live region. To read a change out, call `announce` when a step finishes or fails.

## Why this design

- A vertical list with an icon per step is how build logs and import tools show progress. It reads from top to bottom and keeps working when a step's label or detail is long.
- Status in words as well as icons meets the rule that color and shape are never the only cue.
- Details behind a toggle keep a long run short to scan, with the evidence one click away.

## Sources

- [Use of color (WCAG 1.4.1)](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- [Disclosure pattern (WAI-ARIA)](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)
- [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
