# Keyboard

Every screen built with the library works from the keyboard. This document is the baseline a new page or component follows. The helpers live in `src/lib/keys.ts` (`isMod`, `isMac`, `shortcut`, `keyLabels`, `spokenShortcut`), `src/lib/shortcutHelp.ts` (`useShortcutGroup`, `useFoldAll`, `useEscapeClears`, `useLetterKey`, `inField`, `pressShortcut`, `stepPageTab`, `setShortcutsOpen`, `toggleShortcuts`) and `src/lib/monthKeys.ts` (`useMonthKeys`, `useRangeKeys`, `useStepKeys`). The app-wide keys are in `src/components/ShortcutsDialog.tsx` (`useGlobalShortcuts`, `ShortcutsDialog`); `AppShell` turns them on.

## Usage

Keys work in three layers: the app-wide keys that every page shares, the keys of a page or component that it lists while it is shown, and the keys inside a control (a table, a menu, a picker). Each layer follows the rules below, so the same key does the same thing everywhere.

### When to use

- Use the app-wide keys as they are; a page takes part by marking its buttons (`data-shortcut`) and listing its own keys.
- Add a page key for an action people repeat many times in a row, such as moving to the next record.
- Use a button or a menu item instead for an action done once in a while; a key is a shortcut to a visible control, not the only way to reach it.

### Do

- Check `inField(e.target)` in every letter-key handler, so typing in a field comes first.
- Use `isMod(e)` for ⌘ on a Mac and Ctrl elsewhere, and write the key with `shortcut()` so it reads right on each platform.
- List every key of a page with `useShortcutGroup` while it applies.
- Set `aria-keyshortcuts` on a control that has a key.
- Test each key for its action, the cases it leaves alone and its line in the shortcuts list.

### Don't

- Don't reuse an app-wide key (Shift+K, `?`, G, F, S, C, `/`, `[`, `]`, `.`, Esc) for something else on a page.
- Don't fire a plain-letter key while Ctrl, ⌘ or Alt is held.
- Don't act on a page key while a modal dialog is open.
- Don't toggle on a repeated key event (`e.repeat`).

## App-wide keys

| Keys | Action | How a page takes part |
| --- | --- | --- |
| Shift+K, `?` | Show or hide the shortcuts list | `useShortcutGroup` lists the page's own keys |
| G, then a letter | Go to a page (within 1.5 s) | The letters and pages passed as `goTo` to `useGlobalShortcuts` (`{ i: { label: 'Invoices', to: '/invoices' } }`); pass only pages the person can open |
| ⌘K / Ctrl+K | Command palette | `CommandPalette` with `hotkey` (on by default) |
| ⌘B / Ctrl+B | Fold the side menu; not while typing in a field | `AppShell` with the side menu |
| F, S, C | Press the page's Filters, Sort & group, Columns button | `data-shortcut="filters"`, `"sort"`, `"columns"` on the button (`FiltersMenu`, `SortGroup` and `DataTable` set them) |
| `/` | Focus the page's search | `SearchInput` (`data-shortcut="search"`) |
| `[`, `]`, `.` | Previous or next period, and the current one | `MonthTabs`, or `useMonthKeys`, `useRangeKeys` and `useStepKeys` for other controls |
| Shift+↓, Shift+↑ | Expand or collapse sections, one level at a time | `useFoldAll` |
| Alt+←, Alt+→ (⌥ on a Mac) | Previous or next tab of the page's top tab list | A `role="tablist"`; tabs with `aria-disabled` are skipped |
| Esc | Close a dialog or menu; with none open, clear the filters and set the grouping back to the page's default | `useEscapeClears`; `FiltersMenu`, and `defaultGroup` on `SortGroup` |

Do not reuse these keys for something else on a page. A page that handles its own keys returns early for Shift+letter and Shift+↑/↓ so the app-wide handlers get them. `useLetterKey` adds a page's own letter key with these rules built in.

## Rules for every key handler

- **Typing comes first.** Single letters, `/`, `[`, `]`, `.`, Shift+arrows and Alt+arrows do nothing while the focus is in a field, an open menu, a list box or a dialog. Check with `inField(e.target)` from `shortcutHelp.ts`.
- **Dialogs come first.** Page keys do nothing while a modal dialog is open (`[aria-modal="true"]`); `pressShortcut` and `foldAll` already check this.
- **Respect what was handled.** Return when `e.defaultPrevented` is set, and call `preventDefault()` when the key did something. Ignore `e.repeat` for keys that open or toggle something.
- **Exact modifiers.** A plain-letter key fires only with no Ctrl, ⌘ or Alt held; Shift only where the key is defined with it.
- **Platform modifier.** Use `isMod(e)` for ⌘ on a Mac and Ctrl elsewhere. Ctrl on a Mac stays with the text fields. App-wide letter keys use no modifier, so they are the same on every platform.
- **Shown per platform.** Write keys with `shortcut()`, `keyLabels()` and `spokenShortcut()` from `keys.ts`: "⌘K" on a Mac, "Ctrl+K" elsewhere. Show keys in `Kbd` caps. Set `aria-keyshortcuts` on a control that has a key.

## Listing a page's keys

A page or component with its own keys lists them with `useShortcutGroup({ title, rows })` while it is shown, or passes `null` while the keys do not apply. The shortcuts dialog shows the page's groups above the app-wide ones and closes when the page changes.

```tsx
useShortcutGroup(open ? {
  title: 'Order details',
  rows: [
    { keys: ['J'], what: 'Next order' },
    { keys: ['K'], what: 'Previous order' },
    { keys: ['Esc'], what: 'Close the details' },
  ],
} : null)
```

`AppShell` draws the dialog (`ShortcutsDialog`) with the app-wide keys and the `goTo` pages. An app without the shell draws `ShortcutsDialog` itself, with `resetKey` set to the current path, and calls `useGlobalShortcuts`.

### When to use

- Use the shortcuts dialog to list every key that works on the current page, grouped by what it acts on.
- Use a hint bar or a `Kbd` next to a control instead to show one or two keys where they are used.

### Do

- Title each group by the part of the page it acts on ("Order details", "Table").
- Write `what` as a short sentence-case phrase that starts with a verb ("Open the filters").
- Build `keys` with `keyLabels()` so modifiers show as ⌘ on a Mac and Ctrl elsewhere.
- Pass `null` while the keys do not apply, such as when the panel they act on is closed.

### Don't

- Don't list app-wide keys again in a page group; the dialog shows them below the page's groups.
- Don't list a key the page does not handle, or leave out one it does.
- Don't give two groups on one page the same title; the dialog keys its sections by title.

## Key hints

`Kbd` draws one key as a small cap: a hairline border on the surface color, 12px text in `subtle`. The shortcuts dialog, the search button (⌘K) and hint bars use it. It takes the key's text as its children.

```tsx
<Kbd>{shortcut('mod', 'k')}</Kbd>
{keyLabels('shift', 'K').map((k) => <Kbd key={k}>{k}</Kbd>)}
```

### When to use

- Use `Kbd` to show a key next to the control or text it belongs to, such as on a search button or in a hint bar.
- Use one `Kbd` per key in a combination when the keys are pressed together and listed apart (`keyLabels()`), or one `Kbd` with `shortcut()` for a compact label.
- Use plain text instead in a sentence that explains a key at length, such as this document.

### Do

- Write the key with `shortcut()` or `keyLabels()`, so it reads "⌘K" on a Mac and "Ctrl+K" elsewhere.
- Set `aria-keyshortcuts` on the control the key belongs to; the cap is a visual hint.
- Show only keys that work in the current state.

### Don't

- Don't use `Kbd` for anything that is not a key, such as a count or a code.
- Don't hard-code "⌘" or "Ctrl" in the text.
- Don't show a hint for a key that the shortcuts dialog does not list.

## Sections and trees

- Shift+↓ opens the next closed level of sections that is shown; Shift+↑ closes the deepest open level. Where sections nest (a tree of accounts, sections with rows that open under them), each press moves one level, never everything at once.
- Register a part of the page with `useFoldAll({ expand, collapse })`, or `null` while it has no sections. Each registered part steps its own levels.
- Buttons that do the same say what they do: "Expand a level" and "Collapse a level" on a tree; in Sort & group, pass `sections.nested` for "Fold a level" and "Unfold a level". "Fold all" and "Unfold all" are for one level of sections.
- Actions that need certain rows in view (a search match, a row picked from elsewhere) may open every level above those rows.

## Lists and tables

`DataTable` takes the focus as a whole (`aria-label` "…: arrow keys move between rows") and handles:

| Keys | Action |
| --- | --- |
| ↓, ↑, Home, End | Move between rows; moving past the end loads more |
| → | Open the row's sub-rows |
| ← | Close the row, or go to its parent row |
| Enter | Open the row (`onRowClick`) |
| Space, Shift+Space | Tick the row; with Shift, a range |
| Esc | Clear the ticked rows |

Keys pressed on a control inside the table (an input, button, link, checkbox, switch, column resizer) stay with that control. A focused column resizer takes ← and →.

A plain table whose rows open to details under them puts the keys on each row's details button: ↓, ↑, Home and End move between rows, → shows the details and ← hides them, and Shift+↓ and Shift+↑ open and close every row (`useFoldAll`).

Items that people reorder or move between groups take the keys on their drag handle: Space or Enter picks the item up, the arrow keys move it, Space or Enter drops it and Esc puts it back. While an item is picked up these keys come before the page's and the app's (see [drag-drop.md](drag-drop.md#keyboard)).

Lists that open one item at a time in a side panel use J and K (and ↓, ↑ once an item is open) for next and previous, and Esc to close it (see [page-layout.md](page-layout.md#list-with-a-details-pane)).

## Grids

Editable grids follow spreadsheet keys and list them with `useShortcutGroup`. A new grid uses the same keys for the same actions:

- **Moving:** the arrow keys select a cell. In a text cell of several lines ↑ and ↓ move the caret and leave the cell only from its start or end.
- **Editing:** Enter, F2 or typing edits the cell; Esc cancels the edit.
- **Saving a cell:** Enter and Tab save and move down or right, Shift+Enter and Shift+Tab up or left. Enter on the last row may add a row; Esc in a new row with nothing typed in removes it.
- **Clipboard and history:** ⌘C, ⌘X, ⌘V (Ctrl elsewhere) copy, cut and paste; ⌘Z / Ctrl+Z undoes.
- **Saving the grid:** ⌘S / Ctrl+S.
- **Full screen,** where a grid offers it: one Shift+letter key enters and leaves it, and Esc leaves it.

## Dialogs, menus and pickers

- **Dialog (`Modal`):** Esc and a click outside close it unless `dismissable` is false. An Esc that a list or picker inside used to close itself does not also close the dialog.
- **Confirm dialog (`confirmDialog`, `confirmThen`, `ConfirmHost`):** Esc cancels. For a destructive action the focus starts on Cancel, so a held Enter cannot delete. Its key listener runs first and stops the page and any dialog under it from seeing the key. Focus returns to the control that opened it.
- **Popover** (Filters, Sort & group, Columns, Density, Export): opening moves the focus to its first control; Tab and Shift+Tab go round its controls and do not leave it; ↓ and ↑ move to the next and previous control without going round, a row of choices counting as one (they land on its chosen item). A control that uses ↓ and ↑ itself (a text box, an open list, a calendar) keeps them. Esc, Done and a click outside close it, and the focus returns to the button that opened it.
- **Row of choices** (filter pills, sort keys, order, group tiles, `Segmented`): ← and → move between the choices, Home and End go to the first and last; Space or Enter picks.
- **Columns panel:** Tab reaches each column's move arrows and switch. An arrow at the end of the list stays focusable (`aria-disabled`), so the focus does not drop out of the panel after a move.
- **Menu (`MenuButton`):** opening focuses the first item; ↑, ↓, Home and End move; Esc and Tab close it.
- **Closed dropdowns** (`Select`, `MultiSelect`, `DatePicker`, `TimeInput`, `TimeRangeField`, `DateTimeInput`, `DateTimeRangeField`): Enter or Space opens one; ↓ and ↑ do not, so in a panel they move on to the next control.
- **Select:** once open, ↑, ↓, Enter, Esc and typing a letter to jump. Long lists have a search box; on those, typing a letter on the closed control opens the list with the letter in the search box.
- **Multiple choice (`MultiSelect`):** typing a letter on the closed control opens the list with the letter in the search box. Opening it puts the focus in the search box; ↓ and ↑ move between the search box and the options, Home and End go to the first and last option, Space or Enter ticks, a letter goes back to the search box. Esc and Tab close it with the focus on the button. Delete or Backspace on the button clears the choice.
- **Time field (`TimeInput`, `DateTimeInput`):** `TimeInput` opens with the focus on the hour part, `DateTimeInput` on the calendar. Digits fill the parts, ↑ and ↓ change a part, ← and → move between parts, Enter closes. Tab reaches the hour, minute and second grids, where the arrow keys move and Enter or Space picks.
- **Time parts (`TimeSegmentInput`, and the parts in each time panel):** digits fill a part and move on; ↑ and ↓ change the part, ← and → move between parts, Backspace empties one, `a` and `p` set AM or PM.
- **Time range (`TimeRangeField`):** in the timeline, ← and → move by a block, ↑ and ↓ by a row of six hours, Enter or Space picks the start and then the end. Start and End take typed times.
- **Date and time range (`DateTimeRangeField`):** the range calendar's keys, with time parts in Start and End and the start and end grids under the months.
- **Search field (`SearchInput`):** `/` focuses it, Enter leaves it with the text kept, Esc clears it, a second Esc leaves it.
- **Tabs (`Tabs`, `Segmented`):** the arrow keys select (`activation="auto"`), or only move the focus with Enter or Space selecting (`activation="manual"`) when choosing is slow.
- **Command palette:** ↑ and ↓ move, Enter opens, Esc closes it.

## Tests

A key is tested for its action, for the cases it leaves alone (typing in a field, a dialog open) and for its line in the shortcuts list. Fire keys with `fireEvent.keyDown`. Render with `renderWithProviders` (`src/test/render.tsx`), and add `GlobalKeys` (`src/test/GlobalKeys.tsx`) when the test needs the app-wide keys. A test that opens the shortcuts list sets it back with `setShortcutsOpen(false)`, because its open state is kept at module level and outlives a test.
