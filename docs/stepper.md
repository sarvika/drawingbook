# Stepper

The steps of a multi-step flow, such as a form, a setup or a checkout: which are done, which one is current and which are ahead. Defined in `src/components/Stepper.tsx` (`Stepper`, `Step`).

## Usage

```tsx
<Stepper activeStep={1} label="New order">
  <Step step={0} label="Customer" />
  <Step step={1} label="Items" description="3 added" />
  <Step step={2} label="Delivery" optional />
  <Step step={3} label="Review" />
</Stepper>
```

### When to use

- Use a stepper for a flow of 3 to 7 steps that a person goes through, such as a form, a setup or a checkout.
- With two steps a heading says enough; with more than seven, group related steps.
- Use a `StepList` instead for the steps of work that runs on its own, and `Tabs` for sections that can be visited in any order and do not depend on each other.

### Do

- Keep labels short: "Payment", not "Enter your payment details". A horizontal label stays on one line and is cut with an ellipsis when it does not fit.
- Put longer descriptions, or the fields of each step, in a vertical stepper (`orientation="vertical"`).
- Keep the page's own Back and Continue buttons; the stepper shows where the person is.
- Pass `onStepClick` when steps can be visited in any order, for example to go back and change an earlier step.
- Give the stepper a `label` that names the flow ("New order").

### Don't

- Don't use `state` to mark steps as done; use it for a step that has a problem to fix.
- Don't rely on the stepper as the only navigation of the flow.
- Don't use `narrow="controls"` on a page that already has Back and Continue; use `label` or `none`.
- Don't hide a step that is not available yet; mark it `disabled` so it can still be found and read.

## Parts

| Part | What it is |
|---|---|
| `Stepper` | An ordered list of the steps. Sets the orientation, the track, the density and whether steps are buttons |
| `Step` | One step: its bar or stretch of track, the indicator, the label, and an optional description and content |
| Bar | 4px, one per step, on the `track` color. Filled for done steps and the current step |
| Connector | With `track="on-track"`: a 2px line between indicators. Filled up to the current step |
| Indicator | A 24px circle: the step number, a check once done, a status icon, or a custom node (`indicator`) |
| Label | 13px. Semibold ink for the current step, medium for the others |
| Description | 12px, `subtle`, under the label |
| Summary | Under a horizontal stepper that is too narrow for its labels: the current step, "Step 2 of 4" and, with `onStepClick`, Previous and Next |

## Layouts

| Prop | Values |
|---|---|
| `orientation` | `horizontal` (default): the steps share the width. `vertical`: the steps stack, with room for a description and content under each label |
| `track` | `separated` (default): a bar over each step (beside it when vertical), with the indicator and label under it. `on-track`: the indicators sit on one line, with the labels centered under them (beside them when vertical) |
| `density` | `compact`, `default`, `comfortable`: the space between the bar and the label, and between vertical steps. A `Step` can set its own |

On the track an indicator is always drawn, so `indicator="none"` shows the number there. The space where a connector meets an indicator is `--step-connector-gap` (4px); set it to `0px` to run the line into the circle.

## States

| State | Indicator | Label | Bar |
|---|---|---|---|
| Done | Accent fill with a check | Medium, `ink-2` | Filled |
| Current | 2px accent ring with the number | Semibold, `ink` | Filled |
| Upcoming | 1px `line-strong` ring with the number | Medium, `muted` | Track only |
| Disabled | 45% opacity | 45% opacity | As its progress |

`state` adds a status to one step: `ok` (green, a check), `warn` (amber, a triangle) or `bad` (red, an X). It colors the indicator and the bar, replaces the number with the icon, and is read out with the label ("needs attention", "has a problem"), so color is not the only cue. Use it for a step that has a problem to fix, not to mark steps as done.

`optional` writes "Optional" after the label. `endContent` puts a count or a badge at the end of the label row.

With `onStepClick` each step is a button: on hover the label turns ink and underlines. A disabled step stays a button that can be focused, says it is unavailable and does nothing on click.

## Narrow widths

A horizontal stepper measures its width. Once each step has less than `minStepWidth` (112px), it hides the labels from view and keeps the bars (or the indicators on the track). `narrow` sets what shows under them:

| `narrow` | Shows |
|---|---|
| `controls` (default) | The current label, "Step 2 of 4", and Previous and Next when there is `onStepClick`. They skip disabled steps |
| `label` | The current label and "Step 2 of 4". For a page that already has Back and Continue |
| `none` | Nothing. For a page whose heading already names the step |

In this state the steps are not buttons; navigation moves to Previous and Next. Content under a step stays mounted, so its fields keep what was typed, but it is hidden.

## Motion

Moving forward by one step grows the fill along the stretch just covered (320ms, linear, a `scale` transform so nothing reflows). On the track the stretch is drawn as two halves, one on each step; they fill one after the other, 160ms each, so they read as one line. Going back, jumping more than one step and the first show change the fill at once. The indicator and label colors fade in 150 to 200ms. Under reduced motion every change is instant.

## Accessibility

- The steps are an ordered list (`ol`) named by `label` ("Progress" by default), so screen readers say how many steps there are and which one is being read. It is not a navigation landmark.
- The current step has `aria-current="step"`. Done and upcoming steps add "(completed)" and "(not started)" for screen readers; a `state` adds its words.
- With `onStepClick` each step is a button in the Tab order; Enter and Space act. A disabled step has `aria-disabled` and stays in the Tab order, so it can be found and its label read.
- When the labels are hidden at narrow widths, screen readers still read every step. The summary text is hidden from them, since it repeats the current step; Previous and Next are named with the step they go to ("Next step: Review").
- The indicator is decoration (`aria-hidden`); its meaning is in the label and the words after it.

## Why this design

- An ordered list, not tabs: steps are a sequence with a position, and reaching a step usually depends on the ones before it. Tabs suggest equal sections that can be visited in any order.
- A bar per step shows how far along the flow is at a glance, the way a progress bar does, and still reads as separate steps.
- The fill grows only for one step forward, the common case, so the movement means progress. A jump or a step back is a change of place, not progress, and changes at once.
- Hiding labels at narrow widths keeps every step on one row. Wrapping them would make the bars uneven, and scrolling would hide where the flow ends.

## Sources

- Astryx, Stepper and Step components: https://astryx.atmeta.com/components/Stepper
- WAI-ARIA, `aria-current`: https://www.w3.org/TR/wai-aria-1.2/#aria-current
- Nielsen Norman Group, wizards: https://www.nngroup.com/articles/wizards/
