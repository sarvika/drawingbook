# Choices: chip group, option group, inline confirmation

Asking a person to pick: a quick filter or suggestion, a question with explained answers, a yes or no on an action. Defined in `src/components/Choices.tsx` (`ChipGroup`, `OptionGroup`) and `src/components/Confirm.tsx` (`ConfirmInline`).

## Chip group

A row of pills to pick from: suggested questions, quick filters, saved searches.

```tsx
<ChipGroup label="Saved searches" items={searches.map((s) => ({ value: s.id, label: s.name }))} onPick={open} />
```

- 32px pills, white with a thin edge, in a row that wraps (`layout="wrap"`) or scrolls sideways on one line (`layout="scroll"`).
- `selected` makes the pills toggles: the ones that are on show a check and the soft indigo fill, and are `aria-pressed`.
- An item can have an `icon` or be `disabled`.

For one filter that is on and can be removed, use `Chip` ([status.md](status.md)).

### When to use

- Use a chip group for quick picks that act at once: suggested questions, quick filters, saved searches.
- Pass `selected` when the chips switch filters on and off.
- Use a `Chip` instead for one filter that is on and can be removed.
- Use a [segmented switch](controls.md) or a select instead for a setting with one current value in a form.

### Do

- Keep chip labels to a few words.
- Give the group a `label` that names the set ("Saved searches", "Suggested questions").
- Use `layout="scroll"` where the row must stay on one line, such as above a list or under a text field.

### Don't

- Don't use a chip group for actions that change data; use buttons.
- Don't use `layout="scroll"` when every chip must be seen; chips past the edge are easy to miss.
- Don't pass `selected` for chips that run something once, such as suggested questions; they are not toggles.

## Option group

A question with a few answers, each with a line that explains it.

```tsx
<OptionGroup
  label="How should duplicates be handled?"
  options={[
    { value: 'skip', label: 'Skip them', description: 'Rows that match a record are left out' },
    { value: 'update', label: 'Update the record', description: 'The row replaces the record’s values' },
  ]}
  defaultValue={['skip']}
  onChange={setMode}
/>
```

- Each option is a box with a radio button (`multiple` false) or a checkbox (`multiple`). The whole box is the target. The chosen one has the accent edge and a light indigo fill.
- `value` and `onChange` keep the choice outside; `defaultValue` lets the group keep it.
- `note` adds a text field under the options, for a reason or a detail; the string is its label.
- `onSubmit` adds a submit button. Once submitted, the group shows the chosen answers with a check and can no longer change. Use it for a question asked once (in a form step, or by an assistant). Without it the group is an ordinary setting.
- `readOnly` shows the answer only.

### When to use

- Use an option group for a question with a few answers that each need a line of explanation.
- Use `onSubmit` for a question asked once, in a form step or by an assistant, where the answer starts something.
- Use a select or a [segmented switch](controls.md) instead when the answers are clear without a description.

### Do

- Write the `label` as the question ("How should duplicates be handled?").
- Give each option a `description` that says what happens if it is chosen.
- Set `multiple` only when more than one answer can apply.
- Use `note` when the answer may need a reason or a detail.

### Don't

- Don't use an option group for more than a handful of answers; use a select.
- Don't repeat the label in the description.
- Don't use `onSubmit` for an ordinary setting that can be changed later.

## Inline confirmation

The same question as `confirmDialog`, in the page instead of a dialog.

```tsx
<ConfirmInline title="Archive 3 orders?" message="They move to the archive and can be restored." confirmLabel="Archive" tone="default" onConfirm={archive} />
```

- Use it where an action was proposed rather than started by a click (a suggested change in a panel, an action an assistant wants to take), or where several can wait side by side. For an action the person just started, use `confirmDialog`.
- `tone="danger"` (default) has a red edge, a warning icon and a solid red button.
- `children` sits under the message: what the action covers, such as a `FieldList` or a list of records.
- `onConfirm` can return a promise; the button is busy until it settles.
- Once answered it locks and says what was chosen ("Archive: confirmed" or "Canceled"). `answer` shows a known answer.

### When to use

- Use an inline confirmation for an action proposed in the page rather than started by a click: a suggested change in a panel, an action an assistant wants to take.
- Use it where several confirmations can wait side by side.
- Use `confirmDialog` ([containers.md](containers.md)) instead for an action the person just started.

### Do

- Ask the question in the `title` ("Archive 3 orders?") and say what happens in `message`.
- Name the action in `confirmLabel` ("Archive"), not "OK" or "Yes".
- Show what the action covers in `children`, such as a `FieldList` or a list of records.
- Return a promise from `onConfirm`, so the button stays busy until the action finishes.

### Don't

- Don't use `tone="danger"` (the default) for an action that does not remove or stop anything; set `tone="default"`.
- Don't remove the confirmation once answered; it locks and keeps a record of the answer.
- Don't use an inline confirmation for an action the person just pressed a button to start.

## Keyboard

| Part | Keys |
|---|---|
| Chip group | One Tab stop. ← → (or ↑ ↓) move between pills, Home and End jump, Enter or Space picks |
| Option group, single | One Tab stop. The arrow keys move the choice, as in any radio group |
| Option group, multiple | Each checkbox is a Tab stop; Space switches it |
| Inline confirmation | Tab between Cancel and the confirming button |

## Accessibility

- A chip group is a named `toolbar`.
- An option group is a `fieldset` whose `legend` is the question; the options are native inputs, so they are read with their label and description.
- The focus outline is drawn around the whole option box.
- An inline confirmation is a named region; its result is a `status`, so it is read out once.

## Why this design

- Explained options (a label and a line) cost a little space and save a trip to the help. Native radio buttons and checkboxes give the expected keys and screen reader output with no extra code.
- A question that locks after it is answered keeps a record of what was chosen, in place, which matters when the answer started something.
- A confirmation in the page does not block the rest of the screen, so the person can read the context of a proposed action before answering.

## Sources

- [Toolbar pattern (WAI-ARIA)](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)
- [Radio group pattern (WAI-ARIA)](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)
- [Grouping controls (W3C tutorial)](https://www.w3.org/WAI/tutorials/forms/grouping/)
