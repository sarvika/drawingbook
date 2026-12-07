# Controls: segmented switch, tabs, month picker, date range, dropdown, search bar, sort and group, filters

The controls that change what a screen shows, and the fields of a form. Defined in `src/components/ui.tsx` (`Segmented`, `Tabs`, `Select`, `SearchInput`, `Input`, `Textarea`, `Field`, `FileInput`, `ColorInput`), `src/components/MonthTabs.tsx`, `src/components/SlideText.tsx`, `src/components/DatePicker.tsx` (`DateInput`, `MonthPicker`), `src/components/DateRangeControl.tsx`, `src/components/MultiSelect.tsx`, `src/components/SortGroup.tsx`, `src/components/Filters.tsx`, `src/components/FiltersMenu.tsx`, `src/components/Popover.tsx` and `src/components/data-table/parts.tsx`, with the motion in `src/styles/base.css`.

## Segmented switch

A short row of options where one is chosen. A near-black thumb (`selected`) sits under the chosen option, which is light (`on-selected`) and semibold. The track is the tonal gray. Corners are 10px for the track and 8px for the thumb.

```tsx
<Segmented label="Group by" value={by} onChange={setBy} options={[
  { value: 'customer', label: 'Customer' },
  { value: 'region', label: 'Region', count: 4 },
  { value: 'product', label: 'Product', disabled: true },
]} />
```

| Part | Rule |
|---|---|
| Size | 32px high on desktop (28px options in a 2px track); `size="sm"` 28px (24px options). Phones use 40px options (36px small) |
| Width | The options share the width evenly, so the thumb never needs a width change |
| Counts | A small pill after the label (`count`). It turns light on the thumb |
| Icons | `icon` puts a 14px icon before the label |
| Unavailable | `disabled` dims the option to 45% and the arrow keys skip it |
| Narrow screens | The control scrolls sideways inside its own box |

## Two meanings, two roles

| Use | Prop | Announced as |
|---|---|---|
| Filter or group one view (Status, Group by, Period) | `kind="radio"` (default) | A group of choices; one is selected |
| Change which section of the page shows (the tabs of a page or a card) | `kind="tab"` or `<Tabs>` | A set of tabs; one is selected |

`Tabs` is a `Segmented` with `kind="tab"`.

## Keyboard

- Tab goes to the control once, onto the chosen option.
- The arrow keys move between options and wrap at the ends. Home and End jump to the first and last.
- `activation="auto"` (default): the arrow keys also select.
- `activation="manual"`: the arrow keys only move focus; Enter or Space selects. Use it when choosing navigates to another page or asks to confirm leaving.
- Alt+← and Alt+→ step through the page's first visible tab list from anywhere on the page ([keyboard.md](keyboard.md)).

## Motion

| What | Motion |
|---|---|
| Thumb | Slides in 120ms, `cubic-bezier(0.2, 0, 0.38, 0.9)`, a transform only |
| Label color | 100ms |
| First show | The thumb does not slide; it starts on the chosen option |
| Reduced motion | The thumb jumps |
| Panel under tabs | Swaps at once. No slide, no height animation |

## Month picker

Code: `MonthTabs` (the control for a screen that shows one month), `SlideText` (text that slides when it changes) and `MonthPicker` in `DatePicker.tsx` (the month grid it opens).

```tsx
<MonthTabs value={month} onChange={setMonth} />   // month is yyyy-MM
```

```
( ‹ )   November  2026 ⌄   ( › )   ● This month
 one soft pill, 32px (44px on a phone)
```

- **One pill.** The previous arrow, the month and year, and the next arrow sit in one soft tonal pill, so they read as one control. The month is semibold and the year is lighter. The label has a fixed width, so the pill never changes size when the month changes.
- **Arrows** are round chips inside the pill (28px, 40px on a phone). On hover a chip rises to a white raised surface and its chevron moves 2px in its direction; on press it shrinks to 0.94. The next arrow is dimmed and says "No later month yet" when the next month would be in the future.
- **The label** opens the month grid; while it is open the label is raised and its chevron is turned.
- **This month** is a chip with an accent dot. It slides open beside the pill when you are away from the current month and slides shut when you are back (it is in the page at all times, folded to nothing, and unreachable by keyboard while folded).
- **Stepping** slides the month: the old month leaves toward the side you came from and the new one arrives from the side you are going to (170ms, ease-out). The year slides only when it changes. Left and Right step the month while the pill has focus; `[` and `]` step it and `.` goes to the current month from anywhere on the screen (`useMonthKeys`).
- **The month grid** (`MonthPicker`, with `min` and `max`) opens with a short scale from its top edge (160ms): a year with arrows over January to December in a 3 by 4 grid. Months outside `min`–`max` cannot be picked.
- **Reduced motion:** every slide, scale and fold is off; the text and the pill change at once.
- **Announced:** a change of month is announced once and politely ("Showing June 2026").
- **Sources:** header as the switcher with arrows for stepping ([SAP Fiori](https://www.sap.com/design-system/fiori-design-web/v1-96/ui-elements/date-picker/usage), [Digital.gov Malaysia](https://design.digital.gov.my/en/docs/design/date-picker)); a quiet unavailable state ([Uxcel](https://uxcel.com/lessons/pickers-285)); press to about 0.97, UI motion under 300ms, ease-out ([Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)); a changing value that animates instead of swapping ([NumberFlow](https://github.com/barvian/number-flow), idea only).

## Date field

`DateInput`: a date field with the library's calendar instead of the browser's, with the same `value` (yyyy-MM-dd, or '') and `onChange` as `<input type="date">` (`e.target.value`). `min` and `max` limit the days, `placeholder` is shown while it is empty ("Pick a date"), and `displayFormat` is the date-fns pattern of the date on the field (default `EEE, d MMM yyyy`). The calendar shows a month, Monday first, weekends tinted, today marked. Arrow keys move by day and week, Page Up and Page Down by month, Enter picks, Escape closes; the month name switches to a month and year view.

## Date range

Code: `DateRangeControl`, `DateRangeField` and `useDateRange` in `DateRangeControl.tsx`, both controls opening the same calendar. A start and an end date are picked this way, not with two date fields.

```tsx
const range = useDateRange({ defaultPreset: 'lastMonth', onChange: (preset, [from, to]) => save(preset, from, to) })
<DateRangeControl range={range} />
```

- **`useDateRange`** keeps the choice in the component's state: `defaultPreset`, `startMonth` (the first month of the year that quarters and the year follow, for a fiscal year), `initial` (a range to start from; it becomes a preset when it matches one) and `onChange` (called with the preset and the dates; use it to keep the choice in the page address or elsewhere). It returns `preset`, `from`, `to`, `choosePreset`, `setRange`, `presetDates`, `setFrom`, `setTo` and `isDefault`. The presets are This month, Last month, This quarter, Last quarter, This year and Custom (`PRESET_OPTIONS`).
- **`DateRangeControl`** is the date range of a page or panel: a button like Filters that says the preset and the dates ("Last month · 1–31 Oct 2026", `rangeText`). Its calendar has the presets as pills at the top. `useRangeKeys(range)` adds `[` and `]` to move the range one period back or forward and `.` for this month.
- **`DateRangeField`** is the start and end of a form or a filter panel: it looks like the date field and says the dates, "From 1 Oct 2026" while the end is open, or its placeholder. `endOptional` lets the range be applied with a start only (an open end, with a "No end date" button); `startLocked` keeps the start and lets a click pick the end only (a record that has started); `min` and `max` limit the days.
- **The calendar** shows two months side by side (one on a phone), Monday first, today marked. Above the months, **Start** and **End** show both dates and which one a click sets; either can be chosen there. It opens on Start, or on End when the start is set and the end is empty or the start is locked. A click with Start chosen sets the start day and moves on to End, and clears the end when it falls before the new start. A click with End chosen sets the end day; a day before the start becomes the new start, with the end still to be picked. The start and end are filled circles and the days between a soft band, which follows the pointer while a day is being picked. Each month turns on its own and the right one always stays after the left; a month's name opens a year of months to jump to. The footer says the range and its number of days, with Cancel and Apply; nothing changes until Apply, and Escape or a click outside leaves the range as it was.
- **Keys:** the focus moves to the start day when the calendar opens, so Escape closes the calendar and not a form around it; arrow keys move by day and week, Page Up / Page Down by month (with Shift by year), Home / End to the start and end of the week, and Enter or Space picks the day.

## Dropdown (Select and MultiSelect)

Code: `Select` in `ui.tsx` (a drop-in for a native select), `MultiSelect.tsx` (the same list with checkboxes) and the `.list-in` motion in `base.css`.

```
 All regions                  ⌄      32px field, same box as a text field
╭──────────────────────────────╮     soft ring and shadow, no hard outline
│ ⌕ Search                     │     search as a soft field (long lists)
│ ◉ All regions                │     selected: filled accent mark, the check draws in
│ ▌○ North America       NA    │     one highlight bar slides to the option under the pointer
╰──────────────────────────────╯
```

```tsx
<Select aria-label="Region" value={region} onChange={(e) => setRegion(e.target.value)}>
  <option value="">All regions</option>
  <optgroup label="Americas">
    <option value="na" data-hint="NA">North America</option>
    <option value="sa" data-hint="SA">South America</option>
  </optgroup>
</Select>
```

- **Options.** `<option>` and `<optgroup>` children, as for a native select. On an option, `data-hint` adds a short muted code on the right (searched too), `data-placeholder` marks a "nothing chosen" option (shown muted), `data-person` shows an avatar (the value is the photo address, '' for none) and `title` is its hover text. On the field, `placeholder` shows while no option matches the value, `searchable` always shows the search box (lists of more than eight options get one anyway), `allowCustom` offers what was typed as a value of its own ("Use …"), `autoOpen` opens the list when the control appears and `onClose` is called when it closes.
- **Field.** A soft filled field (no border at rest, the same fill as the month pill) with the value in medium weight and a small raised chip on the right that holds the chevron. On hover the fill deepens; when open or focused the field turns white with the accent ring, and the chip turns soft accent and its chevron turns over. A press shrinks the field very slightly (0.99). A short hint (10 characters or fewer) is a small raised chip on the field. Text fields, date fields and the multi-select use the same filled field, so they match when side by side. The title of a field sits above it (`Field`).
- **List.** A 16px-corner panel with a soft ring and shadow, at least as wide as the field (180px, or 320px when options have hints or long names), up to 300px tall, a search field for long lists, group headings in sentence case, options 40px high (44px on a phone). It opens upward when there is little room below. Each option starts with a round mark: empty for the others, filled accent with a check that draws in for the chosen one, whose name is medium weight; a hint on the right is a small chip. The design was chosen by trying three (a raised field with a leading icon, this filled field, and a rich field with tiles) side by side.
- **Motion.** The list opens from the edge of its field with a short scale (160ms, ease-out; from the bottom edge when it opens upward) and closes faster (110ms). One highlight bar slides (120ms) to the option under the pointer or the arrow keys; it is placed without a slide when the list opens. With reduced motion everything is instant.
- **Keyboard.** Enter or Space opens a closed list; ↓ and ↑ do not, so in a panel they move on to the next control. Open: arrows move, Enter picks, Escape closes only the list, Tab closes it and moves on. In a list without a search field, Home and End jump to the first and last option and typing letters jumps to the option that starts with them (a pause starts over); on a closed field without a search box, typing a letter picks the next option starting with it, as a native select does. On a field with a search box, typing a letter opens the list with the letter in the box.
- **MultiSelect** takes `label`, `allLabel` (what an empty choice is called, "All regions"), `options` (`{ id, label, code, person }`), `value`, `onChange`, `width` and `compact` (the label is not shown above the button but stays its name). An empty choice means all. Opening puts the focus in the search box; ↓ and ↑ move between the box and the options, Home and End go to the first and last option, Space or Enter ticks, a letter goes back to the box, Escape and Tab close it with the focus on the button, and Delete or Backspace on the button clears the choice.
- **Why a custom list.** It has search, hints and groups that a native select cannot show; its keyboard behavior matches a native select ([Baymard](https://baymard.com/research-articles/custom-dropdowns-cause-issues), [a benchmark from Radix, WAI-ARIA and shadcn/ui](https://cdn.jsdelivr.net/npm/@hegemonart/get-design-done@1.60.4/reference/components/select-combobox.md)). A list grows from its field, not from its center ([Emil Kowalski](https://emilkowal.ski/ui/origin-aware-animations)); dropdowns take 150 to 250ms ([Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)). The sliding highlight is a design choice; no source was found for it.

## Search bar

Code: `SearchInput` in `ui.tsx`, for every list that filters by typing. `DataTable` draws it for its `search`.

```tsx
<SearchInput value={q} onChange={setQ} searches={['people', 'teams', 'roles']} count={{ shown: 2, total: 9 }} />
```

```
rest:   ( ⌕ Search people      / )          a filled pill, 32px (44px on a phone)
used:   ( ⌕ ri            2 of 9  ✕ )      grows to at least 18rem, white, accent ring
```

- **A pill that opens up.** At rest it is a filled pill (11rem, or the `w-*` class given) with a magnifier and a `/` hint. While it is used (focused, or holding text) it grows to at least 18rem, turns white and takes the accent ring, and the magnifier turns accent. The width grows over the neighbors (it is laid over them, not in the row), so nothing moves; `grow` says which side it grows toward (`left` for a field at the right end of a row). On a phone it is the full width.
- **Right side.** While empty: the `/` hint (it goes away on focus, and on a phone; `shortcut={false}` removes it and the key). With text: the number of matches (`2 of 9`, when the list passes `count`) and a clear button, both popping in.
- **It says what it searches.** A field that searches several things (`searches`) reads "Search people" while idle and empty, with the word rising to the next one every 2.6 seconds; focused, it lists them all ("Search people, teams, roles"), and with more than three it grows to 22rem. The word stops changing while the field is focused, hovered or has text, and never changes with reduced motion (it then lists them all). The accessible name lists them too ("Search people, teams and roles", or `label`). The screen decides what is searched; the field only names it.
- **Keys.** `/` focuses the field from anywhere on the page, unless another field or a dialog has the focus. Enter leaves the field with the text kept. Escape clears the text; a second Escape leaves the field. The list filters as you type, with no delay.
- **Micro-interactions.**
  - The magnifier tilts and grows on hover and sits upright, larger and accent, on focus.
  - The pill grows with a small overshoot (280ms).
  - The `/` hint lifts and grows on hover.
  - The match count rises in when it changes; at "0 of 9" it turns amber and shakes once.
  - The clear button's cross turns a quarter on hover and shrinks on press.
- **Reduced motion:** the growth, the tilt, the shake and the pop-ins are all instant.
- **Sources:** a magnifier, the text and a clear button ([Visa](https://design.visa.com/patterns/search)); a shortcut hint only while the field is empty and unfocused ([PostHog](https://posthog.com/components/ui/search-input)); a clear button only when there is text, instant filtering ([eBay](https://opensource.ebay.com/evo-web/components/filter-input/css)); a leading magnifier says what the field is ([Apple](https://developer.apple.com/design/human-interface-guidelines/search-fields.md)); the field should look like a real input ([Baymard](https://baymard.com/blog/search-bar-ui)). Chosen from three designs compared side by side.

## Sort and group panel

Code: `SortGroup` in `SortGroup.tsx`.

```tsx
<SortGroup
  sorts={[
    { key: 'name', label: 'Name', order: ['A to Z', 'Z to A'] },
    { key: 'total', label: 'Total', order: ['Largest first', 'Smallest first'] },
  ]}
  sort={sort} reverse={reverse} onSort={(key, rev) => { setSort(key); setReverse(rev) }}
  groups={[{ key: 'none', label: 'None', icon: List }, { key: 'status', label: 'Status', icon: CircleDot }, { key: 'region', label: 'Region', icon: Globe }]}
  group={group} onGroup={setGroup} defaultGroup="none"
  isDefault={sort === 'name' && !reverse && group === 'none'} onReset={reset}
  sections={group === 'none' ? null : { fold, unfold }}
/>
```

```
Sort                        [↓][↑]     direction, with the order in words below
( Name ) ( Total ) ( Last order ) ...  sort chips
A to Z
Group by
[ None ] [ Status ] [ Region ]         tiles with icons
Fold all  Unfold all                   only while grouped
Reset                         [ Done ]
```

- **It stays open** while you change things and the list follows at once, so a change can be seen and undone without reopening a menu. Done, Escape (the focus goes back to the button) or a click outside closes it.
- **The button** has the secondary look; it turns soft accent while open, and a small dot on its corner shows the view is not the default one (`isDefault`). Reset is off while it is.
- **Direction.** Two arrows in a small switch with a sliding thumb; the order is said in words under the chips (each sort's `order`, such as "Largest first" or "A to Z"), because "ascending" means different things for a name and for a count. Choosing another sort goes back to its own first order.
- **Group tiles** have an icon and a name; the chosen one is soft accent with an accent outline.
- **Sections.** While grouped, `sections` adds Fold all and Unfold all (with `nested`, "Fold a level" and "Unfold a level"), and Shift+↓ and Shift+↑ do the same from the keyboard. With the panel closed, Escape sets the grouping back to `defaultGroup`.
- **Motion.** The panel opens from its button with a short scale (160ms) and its rows rise in one after another.
  - *The icon* is two arrows that move apart on hover and cross over while the panel is open; the dot on the corner pops in again whenever the view changes.
  - *Sort chips* are outlined pills with one soft-accent shape that slides to the chosen one (300ms, a small overshoot), as in the filters; a pill lifts a pixel on hover and shrinks on press.
  - *Direction.* The thumb slides (200ms) and the arrow of the chosen direction nudges the way it points; the order text rises in when it changes.
  - *Group tiles* have the same sliding shape (with an outline), lift on hover, and their icon hops up and grows; the chosen tile's icon is a little larger.
  - *Fold all and Unfold all* squeeze and stretch their icon on hover; *Reset* turns its arrow a full circle (when it is on); *Done* lifts a pixel on hover.
  - With reduced motion all of it is instant.
- **Drawn on the page body**, so a card that clips its content does not cut it; the width is 304px, or the screen width less a margin on a phone, where chips and tiles are taller.
- **Why a panel, not a menu.** Sorting and grouping are three independent choices; a one-click menu closes after each and cannot show the direction. Chosen from three designs (a restyled menu, this panel, an always-visible bar) compared side by side.

## Filters

Code: `FiltersMenu`, `FilterChips` and `countFilters` in `FiltersMenu.tsx` (the part a page uses), built from `FiltersButton`, `PillRow`, `AppliedFilters` and `FilterSummary` in `Filters.tsx`. Every list gets its filters this way. The toolbar of a list is always: search at the left; at the right Filters, then Sort & group where the list has an order and grouping, then (on a table) Columns. Export is not in the toolbar: it is in the page header.

**One rule for every list:** a page's filters are not drawn loose in its toolbar. The page gives `FiltersMenu` a list of fields and the menu draws the button (with the count of filters on), the popover, the footer and Done. `FilterChips` with the same fields shows what is on as chips under the toolbar. In a `DataTable` the menu goes in the `toolbar` slot and the chips in `chips`.

| Field `kind` | What it is | Off when |
|---|---|---|
| `select` | A list of values (`options`, each with an optional `group` heading), a dropdown in the panel; `any` names the empty value ("All regions"); `searchable` for a long list | The value is '' |
| `multi` | A list of which several can be chosen, with check boxes and a search box; `any` names the empty choice | Nothing is chosen |
| `pills` | A few exclusive choices (`options` of `{ key, label, n }`); `initial` is the value that means off; `hidden` leaves it out for a while | The value is `initial` |
| `date` | One day (`min`, `max`, `placeholder`) | The value is '' |
| `custom` | A field the page draws itself (`render`); the menu asks `on`, shows `chip` and calls `clear` | `on` is false |

```tsx
const fields: FilterField[] = [
  { kind: 'pills', key: 'status', label: 'Status', value: status, onChange: setStatus, initial: 'all',
    options: [{ key: 'all', label: 'All', n: 42 }, { key: 'open', label: 'Open', n: 9 }, { key: 'paid', label: 'Paid', n: 33 }] },
  { kind: 'select', key: 'customer', label: 'Customer', value: customer, onChange: setCustomer, any: 'All customers', options: customers },
]
<FiltersMenu fields={fields} summary={`Showing ${shown} of ${total} invoices`} />
<FilterChips fields={fields} />
```

```
[ ⚟ Filters 2 ]                            the button: animated icon, count of filters on
╭ Filters
│ Status   ( All 42 ) ( Open 9 ) ( Paid 33 )     one soft shape slides to the chosen pill
│ Customer [ All customers           ⌄ ]
│ Region   [ All regions             ⌄ ]
╰ Showing 9 of 42 invoices              Clear all  [ Done ]
( Status: Open ✕ ) ( Customer: Northwind ✕ )   ↺ Clear all     shown under the toolbar
```

- **The panel is a popover** under the button, the same `Popover` as Sort & group (see Toolbar popover below): a title, the labeled rows, the footer and Done. Its rows rise in one after another each time it opens. It is shut at first, also when filters are on; the chips say what is on. `open` and `onOpenChange` let the page open it (from a key).
- **A fixed frame.** The panel has a fixed height (`height`, default 520px, less on a short screen) and width (`width`, default 400px), and never changes size when its content changes. The title is a fixed header, the fields scroll in the middle, and the footer (`summary`, Clear all and Done) is fixed at the bottom.
- **A row of choices** (`PillRow`) is exclusive. Pills are outlined; the chosen one is marked by one soft-accent shape that slides to it with a small overshoot (300ms), and keeps sliding to the right place if the row wraps differently after a resize. A pill lifts one pixel on hover and its outline darkens, and shrinks to 0.95 on press. A count on a pill rises in when it changes. ← and → move between the pills.
- **The button** has the secondary look, soft accent while open. Its icon is two sliders whose knobs swap sides on hover and while the panel is open. The number of filters on pops in beside the label when it changes. F presses it from anywhere on the page.
- **What is on** shows as chips (`FilterChips`, drawn by `AppliedFilters`) under the toolbar: "Label: value", they pop in one after another, the cross turns a quarter on hover, a removed chip shrinks away before the list changes, and a "Clear all" appears from two chips on (its arrow turns a full circle on hover).
- **The footer** of the panel shows `summary` ("Showing 9 of 42 invoices") and has Clear all, off while nothing is on. `onClear` replaces what Clear all does.
- **Escape** with the panel shut and filters on clears them (`useEscapeClears`).
- **Reduced motion:** the slides, lifts, turns and rises are all off.
- **Phone:** pills are 36px tall and the button 44px.
- **Why this shape.** Chosen from three designs (a panel in the page, a popover like Sort & group, an always-visible bar) compared side by side; the panel is a popover so the toolbar buttons behave the same.

**Not filters, so not in the menu:** the scope of a page (month, team, account, year), a switch of view (Week, Month; Chart, Table), and the fields of a form or dialog. A search-only toolbar stays a search box.

## Toolbar popover

Code: `Popover` in `Popover.tsx` (`open`, `onClose`, `anchor`, `label`, `width`, `padded`, `height`), used by Sort & group, Filters, the date range and the data table's Columns and Density panels (`PanelButton`).

- One look and one behavior for the buttons of a list's toolbar: each opens a panel under itself (never a dialog in the middle of the page and never a block that pushes the table down).
- It is drawn on the page body and placed under its button: a button in the right half of the screen hangs it from its right edge, one in the left half from its left edge. It follows the button on scroll and resize, grows in from the button and shrinks away. A panel taller than the screen scrolls; one with a fixed `height` moves up instead of getting shorter.
- It closes on a click outside and on Escape (the focus returns to the button). A list or date picker opened inside it is used without closing it; Escape then closes that list first, the panel second.
- From the keyboard: opening moves the focus to the first control in the panel; Tab and Shift+Tab go round its controls; ↓ and ↑ move to the next and previous control (a row of choices counts as one).
- Widths: Sort & group 304px, Filters 400px, Columns 288px, Density 216px, the date range 624px. Each has a title (or heading rows) at the top and its actions at the bottom: Reset and Done, a summary with Clear all and Done, Cancel and Apply.

## Form fields

- **`Input` and `Textarea`:** the filled field (32px tall for `Input`), white with the accent ring on focus. `Textarea autosize` grows with its text from `rows` lines to `maxRows` (8), then scrolls. A number field under the mouse wheel lets the page scroll instead of changing its value; number fields have no spin arrows.
- **`Field`:** `label`, the control, then either `error` (red, `role="alert"`, says how to fix it) or `hint`. `optional` adds "(optional)" after the label; required fields carry no marker.
- **`FileInput`:** a drop area ("Choose a file or drag it here") with `accept`, `file`, `onChange` and `disabled`. Once a file is chosen it shows the name and size with Change and a remove button. A dropped file of another type is refused with a message.
- **`ColorInput`:** `label`, `value` (#RRGGBB), `onChange` and `hint`: twelve preset swatches (`PRESET_COLORS`) and a hex field; a typed value is applied once it is a full #RRGGBB.
- **Checkboxes and radio buttons:** native inputs are drawn 16px with a visible edge (`field-strong`) and the accent fill when checked (`base.css`). `CheckBox` is a three-state box (`indeterminate`) and `Switch` an on/off switch, both from the data table's parts.

## Loading after a switch

Keep the old figures on screen. Under 1 second show nothing; after 1 second a thin line runs along the top of the card (`Card fetching`). A skeleton is for the first load only. Tables do not animate on sort, filter or switch. Where the kept data must not be edited while the next set loads, `Refreshing` (or `QueryBoundary` with placeholder data) dims it to 60% and blocks clicks; see [motion-loading.md](motion-loading.md).

## Accessibility

- A switch always has a name (`label`) and uses one Tab stop.
- The chosen option is shown by the thumb, the light text and a heavier weight, never color alone.
- Options are at least 24px high; phones use 36px and more. Month arrows are 28px square (40px on a phone).
- Focus is the shared 2px outline, drawn inside the control so the scroll box does not cut it off.
- A control that changes sections has `role="tablist"`; one that filters has `role="radiogroup"`. Panels are not linked to their tabs with `aria-controls`.
- Toolbar panels are `role="dialog"` with a name; their buttons carry `aria-haspopup="dialog"` and `aria-expanded`.

## Why this design

- A single sliding thumb moved by transform follows Radix Themes (100ms) and Primer (200ms). Equal widths are what let it avoid animating width.
- Tabs and switches both use arrow keys with one Tab stop, as the WAI-ARIA tabs pattern describes. Auto-activation is advised only when the panel appears without delay, so slow or navigating switches use manual activation.
- The selected option is heavier as well as different in color (Radix 400 to 500, Carbon 400 to 600).
- Month changes are announced once and politely (MDN `aria-live`).

## Sources

- Radix Themes segmented control: https://raw.githubusercontent.com/radix-ui/themes/main/packages/radix-ui-themes/src/components/segmented-control.css
- Primer segmented control: https://raw.githubusercontent.com/primer/react/main/packages/react/src/SegmentedControl/SegmentedControl.module.css
- Primer segmented control accessibility: https://primer.style/product/components/segmented-control/accessibility/
- shadcn/ui tabs: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/tabs.tsx
- Carbon content switcher: https://carbondesignsystem.com/components/content-switcher/accessibility/
- WAI-ARIA tabs pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
- Animation duration (Nielsen Norman Group): https://www.nngroup.com/articles/animation-duration/
- Response times (Nielsen Norman Group): https://www.nngroup.com/articles/response-times-3-important-limits/
- TanStack Query keepPreviousData: https://tanstack.com/query/latest/docs/framework/react/guides/paginated-queries
- Animation from interactions (WCAG 2.3.3): https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- aria-live (MDN): https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live
