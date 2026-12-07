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
