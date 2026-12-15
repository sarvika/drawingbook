# Controls: segmented switch, tabs, month picker, date range, dropdown, search bar, sort and group, filters

The controls that change what a screen shows, and the fields of a form. Defined in `src/components/ui.tsx` (`Segmented`, `Tabs`, `Select`, `SearchInput`, `Input`, `Textarea`, `Field`, `FileInput`, `ColorInput`), `src/components/MonthTabs.tsx`, `src/components/SlideText.tsx`, `src/components/DatePicker.tsx` (`DateInput`, `MonthPicker`), `src/components/TimePicker.tsx` (`TimeInput`, `TimeSegmentInput`, `TimeRangeField`, `DateTimeInput`), `src/components/TimeParts.tsx` (`TimeParts`, `TimeGrids`, `HourCycleProvider`), `DateTimeRangeField` in `src/components/DateRangeControl.tsx`, `src/lib/time.ts`, `src/components/DateRangeControl.tsx`, `src/components/MultiSelect.tsx`, `src/components/SortGroup.tsx`, `src/components/Filters.tsx`, `src/components/FiltersMenu.tsx`, `src/components/Popover.tsx` and `src/components/data-table/parts.tsx`, with the motion in `src/styles/base.css`.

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

### When to use

- Use a segmented switch to filter or group one view by one of two to five short options, such as Status, Group by or Period.
- Use [tabs](#tabs) instead when the choice changes which section of a page or card shows.
- Use a [select](#select) instead when the options do not fit in one row or their labels are long.
- Use a [switch](#switch) instead for one on/off setting.

### Do

- Give the control a name with `label` ("Group by").
- Keep each label to one or two words; the options share the width evenly.
- Use `count` for the number of records behind each option.
- Mark an option that does not apply right now with `disabled` instead of removing it, so the others keep their places.
- Use `size="sm"` in a card header or a dense toolbar.

### Don't

- Don't use it for actions: every option is a state, and one is always chosen.
- Don't put more than five options in it; on a narrow screen the extra ones scroll out of sight.
- Don't keep the default `activation="auto"` when choosing an option navigates or loads slowly; use `activation="manual"`.
- Don't show the chosen option by color alone; the thumb and the heavier weight carry it.

## Two meanings, two roles

| Use | Prop | Announced as |
|---|---|---|
| Filter or group one view (Status, Group by, Period) | `kind="radio"` (default) | A group of choices; one is selected |
| Change which section of the page shows (the tabs of a page or a card) | `kind="tab"` or `<Tabs>` | A set of tabs; one is selected |

`Tabs` is a `Segmented` with `kind="tab"`.

## Tabs

`Tabs` switches which section of a page or card shows. It is a `Segmented` with `kind="tab"`: the same look, size and keyboard, announced as a tab list (`role="tablist"`). The panel under it swaps at once.

```tsx
<Tabs label="Invoice" value={tab} onChange={setTab} options={[
  { value: 'details', label: 'Details' },
  { value: 'payments', label: 'Payments', count: 3 },
  { value: 'activity', label: 'Activity' },
]} />
```

### When to use

- Use tabs to switch between sections of one page or card that hold different content, such as Details, Payments and Activity.
- Use a [segmented switch](#segmented-switch) instead when the options filter or group the same view.
- Use separate pages in the navigation instead when each section is a destination of its own.

### Do

- Name the tab list with `label`.
- Name each tab with a short noun for its section.
- Use `activation="manual"` when choosing a tab navigates to another page, loads slowly or asks to confirm leaving.
- Keep the previous panel's figures on screen while the next one loads ([Loading after a switch](#loading-after-a-switch)).

### Don't

- Don't animate the panel under the tabs: it swaps at once, with no slide and no height change.
- Don't use tabs to filter a list; a segmented switch is announced as a group of choices, which is what a filter is.
- Don't put a second row of tabs inside a tab panel.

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

- **One pill.** The previous arrow, the month and year, and the next arrow sit in one soft tonal pill, 32px high (44px on a phone), so they read as one control. A This month chip follows the pill. The month is semibold and the year is lighter. The label has a fixed width, so the pill never changes size when the month changes.
- **Arrows** are round chips inside the pill (28px, 40px on a phone). On hover a chip rises to a white raised surface and its chevron moves 2px in its direction; on press it shrinks to 0.94. The next arrow is dimmed and says "No later month yet" when the next month would be in the future.
- **The label** opens the month grid; while it is open the label is raised and its chevron is turned.
- **This month** is a chip with an accent dot. It slides open beside the pill when you are away from the current month and slides shut when you are back (it is in the page at all times, folded to nothing, and unreachable by keyboard while folded).
- **Stepping** slides the month: the old month leaves toward the side you came from and the new one arrives from the side you are going to (170ms, ease-out). The year slides only when it changes. Left and Right step the month while the pill has focus; `[` and `]` step it and `.` goes to the current month from anywhere on the screen (`useMonthKeys`).
- **The month grid** (`MonthPicker`, with `min` and `max`) opens with a short scale from its top edge (160ms): a year with arrows over January to December in a 3 by 4 grid. Months outside `min`–`max` cannot be picked. On its own, `MonthPicker` shows its `children` as the button; `variant="field"` draws that button as a 36px form field with an edge, for a month in a form.
- **Reduced motion:** every slide, scale and fold is off; the text and the pill change at once.
- **Announced:** a change of month is announced once and politely ("Showing June 2026").
- **Sources:** header as the switcher with arrows for stepping ([SAP Fiori](https://www.sap.com/design-system/fiori-design-web/v1-96/ui-elements/date-picker/usage), [Digital.gov Malaysia](https://design.digital.gov.my/en/docs/design/date-picker)); a quiet unavailable state ([Uxcel](https://uxcel.com/lessons/pickers-285)); press to about 0.97, UI motion under 300ms, ease-out ([Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)); a changing value that animates instead of swapping ([NumberFlow](https://github.com/barvian/number-flow), idea only).

### When to use

- Use the month picker on a screen that shows one month of data at a time, such as a monthly report of orders or revenue.
- Use a [date range](#date-range) instead when the period can be any span of days, a quarter or a year.
- Use a [date field](#date-field) instead to pick one day in a form.

### Do

- Pass the month as a `yyyy-MM` string in `value`.
- Add `useMonthKeys` so `[`, `]` and `.` step the month from anywhere on the screen.
- Place it in the page header or toolbar of the screen it scopes.
- Keep the previous month's figures on screen while the next month loads.

### Don't

- Don't put the month in the Filters menu; it is the scope of the page, not a filter.
- Don't put two month pickers on one screen; the step keys move one month.
- Don't announce the change yourself; the control announces the new month once.

## Slide text

`SlideText` is text that slides when its value changes: the old text leaves toward the side you came from and the new text arrives from the side you are going to (170ms). `order` puts the values in order (a month number, a year), so a higher value slides in from the right. The month picker and the calendars use it for their titles. With reduced motion the text changes at once, and screen readers get the current text only.

```tsx
<SlideText value={format(date, 'MMMM')} order={date.getFullYear() * 12 + date.getMonth()} />
<SlideText value={`Week ${week}`} order={week} width={96} />
```

While the two texts cross, the box is as wide as the wider one. `width` (in pixels) keeps it one size, with the text centered, so the parts beside it never move.

### When to use

- Use slide text for a label that steps through ordered values, such as a month, a year or a page number, so the direction of the step is visible.
- Use plain text instead for values that have no order, such as a name or a status.
- Use the [month picker](#month-picker) instead of building a month stepper from slide text.

### Do

- Give `order` a number that rises with the value, such as `year * 12 + month` for a month across years.
- Give the parent a fixed width, so the box does not grow while the two texts cross.
- Slide only the part that changed: the month picker slides the year only when the year changes.

### Don't

- Don't use it for text that changes without a step from the person, such as a live count.
- Don't use it for long text; it does not wrap.
- Don't add an announcement for each step on top of it; the control that owns it announces the change.

## Date field

`DateInput`: a date field with the library's calendar instead of the browser's, with the same `value` (yyyy-MM-dd, or '') and `onChange` as `<input type="date">` (`e.target.value`). `min` and `max` limit the days, `placeholder` is shown while it is empty ("Pick a date"), and `displayFormat` is the date-fns pattern of the date on the field (default `EEE, d MMM yyyy`). The calendar shows a month, Monday first, weekends tinted, today marked. Arrow keys move by day and week, Page Up and Page Down by month, Enter picks, Escape closes; the month name switches to a month and year view.

### When to use

- Use a date field to pick one day in a form or a filter panel, such as a due date or an invoice date.
- Put a [time field](#time-field) next to it when the time of day matters too.
- Use a [date range](#date-range) instead for a start and an end date.
- Use the [month picker](#month-picker) instead when a screen shows one month.

### Do

- Wrap it in `Field` with a label.
- Set `min` and `max` when only some days are valid.
- Keep the value as `yyyy-MM-dd`, or '' for no date, and read it from `e.target.value`.
- Change `placeholder` to say what the date is for when "Pick a date" is not enough.

### Don't

- Don't use the browser's `<input type="date">`; its calendar and keyboard differ in each browser.
- Don't use two date fields for a start and an end date.
- Don't change `displayFormat` for one field only; dates read the same across the app.

## Time field

The time controls share the date field's look and one way of picking a time: **parts** to type in, over **grids** that show every hour and the minute marks at once. Nothing scrolls.

| Control | Value | Panel | Use for |
|---|---|---|---|
| `TimeInput` | `value`, `onChange(e)` like `<input type="time">` | Parts over the hour, minute and second grids | One time of day in a form |
| `TimeSegmentInput` | `value`, `onChange(e)` | None: the parts typed in place | Dense forms and table cells, and people who type |
| `TimeRangeField` | `from`, `to`, `onChange(from, to)` | The day as a timeline of blocks, with Start and End above it | A start and an end on one day |
| `DateTimeInput` | `value` (yyyy-MM-ddTHH:mm), `onChange(e)` like `<input type="datetime-local">` | The month calendar beside the parts and grids | One moment, such as a due date and time |
| `DateTimeRangeField` | `from`, `to` (yyyy-MM-ddTHH:mm), `onChange(from, to)` | The range calendar with a time on Start and on End | A start and an end on different days, such as 1 Jan 3:00 AM to 4 Jan 12:00 PM |

Values are 24-hour times, HH:mm, or HH:mm:ss with `seconds`, or '' for none, whatever the field shows.

### Parts and grids

- **Parts** (`TimeParts`): hour, minute, second with `seconds`, and AM/PM in 12-hour time. Any time can be typed here, to the minute or the second, whatever the grids show. Digits fill a part and move on to the next one; a digit that cannot start a two-digit hour or minute fills the part on its own. ↑ and ↓ change the focused part and wrap round, ← and → move between parts, Backspace empties a part, `a` and `p` set AM or PM. Enter fills empty minutes and seconds with 00 and closes the panel.
- **Grids** (`TimeGrids`): every hour (24, or 12 with AM and PM), the minute marks every `step` minutes (at least 5; default 5), and with `seconds` the second marks every 5 seconds. The grids sit side by side, or one under another with `layout="stack"` for a narrow panel. A pick keeps the other parts of the time. Times outside `min`–`max` cannot be picked, and a pick that would fall outside them moves to the nearest allowed time. In each grid the arrow keys move and Enter or Space picks; each grid is one Tab stop.
- **`TimeInput`** applies each change at once. Picking an hour keeps the panel open; picking a minute (or a second, with `seconds`) closes it. Clear empties the field and Now picks the current time when it is allowed.

### 12-hour and 24-hour time

Every time control takes `hourCycle`: `24` shows 14:30, `12` shows 2:30 PM. The default comes from `HourCycleProvider`, set once near the root of the app from the person's settings or locale; without one it is 24. A control's own `hourCycle` overrides the provider. The hour cycle changes only what is shown, never the value.

| | 24-hour | 12-hour |
|---|---|---|
| Field | 14:30 | 2:30 PM |
| Parts | 14 : 30 | 02 : 30 PM |
| Hour grid | 00–23 | 12, 1–11, with AM and PM |
| Timeline labels | 09 | 9 AM |
| Date and time range | Fri 1 Jan, 03:00 – Mon 4 Jan, 12:00 | Fri 1 Jan, 3:00 AM – Mon 4 Jan, 12:00 PM |

### Time range on one day

`TimeRangeField` shows the day as a timeline: four rows of six hours, each hour split into blocks of `step` minutes (15, 30 or 60; default 15). It works like the [date range](#date-range): Start and End above the timeline show both times and which one a click sets. A click on a block sets the start and moves on to End; a second click sets the end at the end of that block. The time between is shaded, also while the pointer moves. Start and End also take a typed time, to the minute or second. An end at midnight is `24:00`. The footer shows the range and its length; Apply is off until the end is after the start, and nothing changes before Apply. In the timeline ←, →, ↑ and ↓ move by a block and by a row of six hours.

### Date and time

`DateTimeInput` puts the month calendar beside the parts and grids. Picking a day keeps the time; a day without a time starts at 00:00, and a time without a day goes with today. On the first and last allowed days the grids keep to the times of `min` and `max`. `dateFormat` sets the date part on the field.

`DateTimeRangeField` opens the range calendar with a time on each side: the days are picked as on the date range, the start and end times are typed in the Start and End cards or picked on the start and end grids under the months. A new day keeps its side's time. The start time defaults to 00:00 and the end time to 23:59. The footer shows both moments and the length between, such as "Fri 1 Jan, 3:00 AM – Mon 4 Jan, 12:00 PM · 3 d 9 h"; Apply is off until the end is after the start.

### When to use

- Use `TimeInput` for the time of day in a form, such as a meeting start or a delivery slot.
- Use `TimeSegmentInput` where a panel would cover other fields, such as a row of a table, or where people enter many times in a row.
- Use `TimeRangeField` for a start and an end on one day, such as a shift or opening hours.
- Use `DateTimeInput` for one moment, and `DateTimeRangeField` for a span that can cross days, such as a maintenance window.
- Use `seconds` only where seconds matter, such as logs or schedules of automated jobs.
- Use a number input instead for a duration; these are times of day.

### Do

- Wrap each in `Field` with a label. Give `TimeSegmentInput`, `TimeRangeField` and `DateTimeRangeField` an `aria-label` too.
- Set `step` to the marks the task needs; the parts still take any minute.
- Set `min` and `max` when only some times are valid, such as working hours.
- Set the hour cycle once with `HourCycleProvider`, from the person's setting or locale.

### Don't

- Don't use the browser's `<input type="time">` or `<input type="datetime-local">`; their controls and keyboard differ in each browser.
- Don't use a `Select` or a scrolling list of times.
- Don't use two time fields for a start and an end; use a range field.
- Don't store a 12-hour string; the value is always 24-hour, and `hourCycle` only changes what is shown.
- Don't mix hour cycles on one screen.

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

### When to use

- Use `DateRangeControl` for the period a page or panel shows when it is not always one calendar month, with presets such as Last quarter or This year.
- Use `DateRangeField` for the start and end dates of a record in a form or a filter panel.
- Use the [month picker](#month-picker) instead when the screen always shows one month, and a [date field](#date-field) for one day.

### Do

- Set `defaultPreset` to the period most people need, and `startMonth` when the year is a fiscal year.
- Keep the choice through `onChange`, for example in the page address, so a reload shows the same period.
- Add `useRangeKeys(range)` on a page whose content follows the range.
- Use `endOptional` for a record that can have no end date, and `startLocked` for one that has already started.

### Don't

- Don't use two date fields for a start and an end date.
- Don't put the page's period in the Filters menu; it is the scope of the page.
- Don't repeat the dates in a label beside `DateRangeControl`; the button already says the preset and the dates.

## Dropdown (Select and MultiSelect)

Code: `Select` in `ui.tsx` (a drop-in for a native select), `MultiSelect.tsx` (the same list with checkboxes) and the `.list-in` motion in `base.css`.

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
- **Field.** A soft filled field, 32px high like a text field (no border at rest, the same fill as the month pill), with the value in medium weight and a small raised chip on the right that holds the chevron. On hover the fill deepens; when open or focused the field turns white with the accent ring, and the chip turns soft accent and its chevron turns over. A press shrinks the field very slightly (0.99). A short hint (10 characters or fewer) is a small raised chip on the field. Text fields, date fields and the multi-select use the same filled field, so they match when side by side. The title of a field sits above it (`Field`).
- **List.** A 16px-corner panel with a soft ring and shadow, at least as wide as the field (180px, or 320px when options have hints or long names), up to 300px tall, a search field for long lists, group headings in sentence case, options 40px high (44px on a phone). It opens upward when there is little room below. Each option starts with a round mark: empty for the others, filled accent with a check that draws in for the chosen one, whose name is medium weight; a hint on the right is a small chip. The design was chosen by trying three (a raised field with a leading icon, this filled field, and a rich field with tiles) side by side.
- **Motion.** The list opens from the edge of its field with a short scale (160ms, ease-out; from the bottom edge when it opens upward) and closes faster (110ms). One highlight bar slides (120ms) to the option under the pointer or the arrow keys; it is placed without a slide when the list opens. With reduced motion everything is instant.
- **Keyboard.** Enter or Space opens a closed list; ↓ and ↑ do not, so in a panel they move on to the next control. Open: arrows move, Enter picks, Escape closes only the list, Tab closes it and moves on. In a list without a search field, Home and End jump to the first and last option and typing letters jumps to the option that starts with them (a pause starts over); on a closed field without a search box, typing a letter picks the next option starting with it, as a native select does. On a field with a search box, typing a letter opens the list with the letter in the box.
- **MultiSelect** takes `label`, `allLabel` (what an empty choice is called, "All regions"), `options` (`{ id, label, code, person }`), `value`, `onChange`, `width` and `compact` (the label is not shown above the button but stays its name). An empty choice means all. Opening puts the focus in the search box; ↓ and ↑ move between the box and the options, Home and End go to the first and last option, Space or Enter ticks, a letter goes back to the box, Escape and Tab close it with the focus on the button, and Delete or Backspace on the button clears the choice.
- **Why a custom list.** It has search, hints and groups that a native select cannot show; its keyboard behavior matches a native select ([Baymard](https://baymard.com/research-articles/custom-dropdowns-cause-issues), [a benchmark from Radix, WAI-ARIA and shadcn/ui](https://cdn.jsdelivr.net/npm/@hegemonart/get-design-done@1.60.4/reference/components/select-combobox.md)). A list grows from its field, not from its center ([Emil Kowalski](https://emilkowal.ski/ui/origin-aware-animations)); dropdowns take 150 to 250ms ([Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)). The sliding highlight is a design choice; no source was found for it.

## Select

`Select` picks one value from a list. It takes `<option>` and `<optgroup>` children and the same `value` and `onChange` as a native select; its field, list, keyboard and motion are described under [Dropdown](#dropdown-select-and-multiselect).

### When to use

- Use a select to pick one value from more options than fit in a row, such as a region, a customer or a status in a form or a filter panel.
- Use a [segmented switch](#segmented-switch) instead for two to five short options that should all stay visible.
- Use a [multi-select](#multi-select) instead when several values can be chosen.

### Do

- Give it a name: wrap it in `Field` with a label, or pass `aria-label`.
- Start with an option for no choice ("All regions"), marked `data-placeholder` when it means nothing is chosen.
- Group a long list with `<optgroup>`, and add `data-hint` for a short code people search by.
- Use `allowCustom` only where a value outside the list is valid.

### Don't

- Don't use a native `<select>` beside it; the two look and behave differently.
- Don't set `searchable` on a short list; a list of more than eight options gets a search box anyway.
- Don't use it to run actions; a select holds a value.

## Multi-select

`MultiSelect` picks several values from a list with check boxes and a search box. An empty choice means all; the button says `allLabel` then. Its props and keyboard are described under [Dropdown](#dropdown-select-and-multiselect).

```tsx
<MultiSelect label="Teams" allLabel="All teams" options={teams} value={chosen} onChange={setChosen} />
```

### When to use

- Use a multi-select to pick several values from a list, such as the teams or regions a report covers.
- Use a [select](#select) instead when only one value can be chosen.
- Use [checkboxes](#checkbox) instead for a few options that should all stay visible in a form.

### Do

- Name the empty choice with `allLabel` ("All teams"), since an empty choice means all.
- Pass `compact` in a toolbar, where the label above the button would take too much room.
- Give options a `code` when people know them by a short code, and `person` for a list of people.

### Don't

- Don't add an "All" option to `options`; clearing the choice already means all.
- Don't use it for a list of two or three options; show checkboxes instead.
- Don't hide the label: with `compact` it still names the button for screen readers, so keep it meaningful.

## Search, filter and sort

The toolbar of a list holds the controls that narrow and order it, always in the same places:

1. The [search bar](#search-bar) at the left.
2. At the right, [Filters](#filters) (`FiltersMenu`), then [Sort & group](#sort-and-group-panel) (`SortGroup`) where the list has an order and grouping, then Columns on a table.
3. Under the toolbar, the filters that are on, as chips (`FilterChips`).

Export is not in the toolbar; it is in the page header. Each button opens a [toolbar popover](#toolbar-popover) under itself. `/` focuses the search, F opens Filters, and Escape clears the filters when no panel is open.

### When to use

- Use this toolbar above every list or table that people search, filter or reorder.
- Use the search bar alone when typing is the only way to narrow the list.
- Use a [segmented switch](#segmented-switch) or the page's scope controls (month, date range) instead for a choice of view or period; those are not filters.

### Do

- Keep the order: search at the left, then Filters, Sort & group and Columns at the right.
- Pass `count` to the search bar and `summary` to the filters, so people see how many records are left.
- Show the filters that are on as chips under the toolbar, with Clear all.
- Pass `isDefault` to `SortGroup`, so its button shows a dot while the view is not the default one.

### Don't

- Don't draw filter fields loose in the toolbar; give them to `FiltersMenu`.
- Don't put Export, the month or the team in the toolbar's filters.
- Don't open a toolbar panel as a dialog in the middle of the page or as a block that pushes the list down.

## Search bar

Code: `SearchInput` in `ui.tsx`, for every list that filters by typing. `DataTable` draws it for its `search`.

```tsx
<SearchInput value={q} onChange={setQ} searches={['people', 'teams', 'roles']} count={{ shown: 2, total: 9 }} />
```

- **A pill that opens up.** At rest it is a filled pill, 32px high (44px on a phone), 11rem wide (or the `w-*` class given), with a magnifier and a `/` hint. While it is used (focused, or holding text) it grows to at least 18rem, turns white and takes the accent ring, and the magnifier turns accent. The width grows over the neighbors (it is laid over them, not in the row), so nothing moves; `grow` says which side it grows toward (`left` for a field at the right end of a row). On a phone it is the full width.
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

### When to use

- Use the search bar at the left of the toolbar of any list that filters by typing.
- Use `searches` when the field searches several things, so it says what it searches.
- Use [Filters](#filters) instead to narrow a list by a field's value, such as a status or a region.

### Do

- Pass `count` so the field shows how many records match ("2 of 9").
- Use `grow="left"` for a field at the right end of a row, so it grows over its neighbors toward the left.
- Filter the list as the person types, with no delay and no search button.
- Pass `label` when the generated name ("Search people, teams and roles") does not fit the screen.

### Don't

- Don't put more than one search bar on a page that keeps the `/` shortcut; pass `shortcut={false}` to the others.
- Don't put a separate search button or label beside it; the magnifier says what the field is.
- Don't use it for a value in a form; use a [text input](#text-input).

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

The panel holds, from top to bottom:

1. **Sort**, with the direction switch on its right, the sort chips, and the order in words under them ("A to Z").
2. **Group by**, with a tile and an icon for each grouping.
3. **Fold all** and **Unfold all**, only while grouped.
4. **Reset** at the left and **Done** at the right.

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

### When to use

- Use the sort and group panel in the toolbar of a list that people reorder or split into groups.
- Leave it out when the list has one fixed order and no grouping.
- Use a [segmented switch](#segmented-switch) instead when grouping is the main choice of the view and should stay visible.

### Do

- Give each sort an `order` in words ("Largest first", "A to Z"), not "ascending" and "descending".
- Pass `isDefault` and `onReset`, so the button shows when the view has changed and Reset puts it back.
- Pass `sections` while grouped, so Fold all and Unfold all appear.
- Give each group tile an `icon` that says what it groups by.

### Don't

- Don't close the panel after each change; it stays open so a change can be seen and undone.
- Don't put filters in it; they belong in the Filters menu.
- Don't offer a grouping that leaves every record in its own group.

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

The parts are the Filters button with the count of filters on; the panel with a title, one labeled row per field and a footer with the summary ("Showing 9 of 42 invoices"), Clear all and Done; and, under the toolbar, a chip for each filter that is on ("Status: Open") with Clear all.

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

### When to use

- Use filters to narrow a list by the values of its fields, such as status, customer or region.
- Use the [search bar](#search-bar) instead to narrow it by typed text.
- Use the page's scope controls (month, date range, team) or a [segmented switch](#segmented-switch) instead for the scope of a page or a switch of view.

### Do

- Give `FiltersMenu` the list of fields and let it draw the button, the panel and the footer.
- Pass the same fields to `FilterChips`, so what is on shows under the toolbar.
- Pick the field `kind` by the choice: `pills` for a few exclusive values with counts, `select` for a longer list, `multi` when several values can be on.
- Pass `summary` with the number of records shown ("Showing 9 of 42 invoices").
- Name the empty value with `any` ("All customers").

### Don't

- Don't draw filter fields loose in the toolbar.
- Don't put the fields of a form or dialog in a filters panel.
- Don't put the scope of the page (month, team, year) or a switch of view in the menu.
- Don't open the panel on its own when filters are on; the chips say what is on.

## Toolbar popover

Code: `Popover` in `Popover.tsx` (`open`, `onClose`, `anchor`, `label`, `width`, `padded`, `height`), used by Sort & group, Filters, the date range and the data table's Columns and Density panels (`PanelButton`).

- One look and one behavior for the buttons of a list's toolbar: each opens a panel under itself (never a dialog in the middle of the page and never a block that pushes the table down).
- It is drawn on the page body and placed under its button: a button in the right half of the screen hangs it from its right edge, one in the left half from its left edge. It follows the button on scroll and resize, grows in from the button and shrinks away. A panel that does not fit under the button opens above it when there is more room there; a panel taller than that room scrolls. One with a fixed `height` moves up instead of getting shorter.
- It closes on a click outside and on Escape (the focus returns to the button). A list or date picker opened inside it is used without closing it; Escape then closes that list first, the panel second.
- From the keyboard: opening moves the focus to the first control in the panel; Tab and Shift+Tab go round its controls; ↓ and ↑ move to the next and previous control (a row of choices counts as one).
- Widths: Sort & group 304px, Filters 400px, Columns 288px, Density 216px, the date range 624px. Each has a title (or heading rows) at the top and its actions at the bottom: Reset and Done, a summary with Clear all and Done, Cancel and Apply.

## Form fields

- **`Field`:** `label`, the control, then either `error` (red, `role="alert"`, says how to fix it) or `hint`. `optional` adds "(optional)" after the label; required fields carry no marker.
- **The controls:** [text input](#text-input) (`Input`, `Textarea`), [select](#select), [multi-select](#multi-select), [date field](#date-field), [date range](#date-range), [checkbox](#checkbox), [switch](#switch), [file input](#file-input) and [color input](#color-input). They share the filled field, so they match when side by side.

## Text input

`Input` and `Textarea` are the text fields of a form, with the same props as a native `<input>` and `<textarea>`. Both are the filled field (32px tall for `Input`), white with the accent ring on focus. `Textarea autosize` grows with its text from `rows` lines to `maxRows` (8), then scrolls. A number field under the mouse wheel lets the page scroll instead of changing its value; number fields have no spin arrows.

```tsx
<Field label="Order name" error={nameError}>
  <Input value={name} onChange={(e) => setName(e.target.value)} />
</Field>
<Field label="Notes" optional>
  <Textarea autosize rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
</Field>
```

### When to use

- Use `Input` for a short value on one line, such as a name, an amount or an email address, and `Textarea` for text that can run to several lines.
- Use a [select](#select) instead when the value comes from a known list.
- Use the [search bar](#search-bar) instead to filter a list by typing, and a [date field](#date-field) for a date.

### Do

- Wrap each field in `Field` with a label; mark the fields that can be left empty with `optional`.
- Say how to fix a wrong value in `error` ("Enter an amount above 0"), not only that it is wrong.
- Use `autosize` on a `Textarea` whose length varies, and `maxRows` to cap it.
- Set `type` (`number`, `email`) so phones show the matching keyboard.

### Don't

- Don't use the placeholder as the label; it disappears once the person types.
- Don't mark required fields with an asterisk; required fields carry no marker.
- Don't show `hint` and `error` together; the error replaces the hint.

## Checkbox

Native checkboxes and radio buttons are drawn 16px with a visible edge (`field-strong`) and the accent fill when checked (`base.css`). `CheckBox` (`checked`, `indeterminate`, `onChange`, `label`) is a three-state box from the data table's parts: the check draws in, and the box shrinks on press. `onChange` also says whether Shift was held, for selecting a run of rows.

```tsx
<CheckBox label="Select all orders" checked={all} indeterminate={some && !all} onChange={(next) => selectAll(next)} />
```

### When to use

- Use a checkbox for a choice that is applied with the rest of a form, or to select rows in a list.
- Use `CheckBox` with `indeterminate` for a box that stands for a group where only some items are selected.
- Use a [switch](#switch) instead for a setting that takes effect at once, and a [segmented switch](#segmented-switch) or radio buttons for one choice of several.

### Do

- Give every box a name: a native box inside a `<label>` with its text, or `label` on `CheckBox`.
- Word the label so ticked means yes ("Send a copy by email").
- Use `indeterminate` on a select-all box while only some rows are selected.

### Don't

- Don't use a checkbox to run an action at once; use a switch or a button.
- Don't use a single checkbox for two opposite labels; it reads as yes or no.
- Don't draw your own box; use a native checkbox or `CheckBox`.

## Switch

`Switch` (`on`, `onChange`, `label`, `disabled`) is a small on/off switch from the data table's parts. Its knob slides with a small overshoot, and it is announced as a switch (`role="switch"`).

```tsx
<Switch label="Show archived records" on={archived} onChange={setArchived} />
```

### When to use

- Use a switch for one setting that takes effect as soon as it is changed, such as showing archived records or a column.
- Use a [checkbox](#checkbox) instead for a choice that is applied with a Save button.
- Use a [segmented switch](#segmented-switch) instead when the two states have their own names, such as Chart and Table.

### Do

- Give it a `label` that names the setting, not the action ("Email reminders", not "Turn on email reminders").
- Place the visible label beside the switch, at its left.
- Apply the change at once, and show the result where the person can see it.
- Use `disabled` when the setting does not apply, and say why nearby.

### Don't

- Don't use a switch inside a form that needs Save; use a checkbox.
- Don't use a switch for a choice that needs confirming; changing it should not open a dialog.
- Don't change the label with the state ("On", "Off"); the switch shows the state.

## File input

`FileInput` is a drop area ("Choose a file or drag it here") with `accept`, `file`, `onChange` and `disabled`. Once a file is chosen it shows the name and size with Change and a remove button. A dropped file of another type is refused with a message.

```tsx
<FileInput accept=".csv,.xlsx" file={file} onChange={setFile} />
```

### When to use

- Use a file input to choose one file in a form, such as a spreadsheet of orders to import.
- Use a button that opens the file chooser instead when the file is sent at once with no form around it.
- Use a [text input](#text-input) instead when the content can be pasted as text.

### Do

- Set `accept` to the file types the next step can read (".csv,.xlsx").
- Wrap it in `Field` with a label, and say the accepted types and size limit in `hint`.
- Check the file's content after it is chosen and show a problem with `error` on the `Field`.

### Don't

- Don't leave `accept` empty when only some types work; a wrong file is then caught only later.
- Don't start an upload or import the moment a file is chosen inside a form; wait for the form's button.
- Don't use it for several files; it holds one file.

## Color input

`ColorInput` (`label`, `value` as #RRGGBB, `onChange`, `hint`) picks a color in the app's style instead of the browser's color picker: twelve preset swatches (`PRESET_COLORS`) and a hex field. A typed value is applied once it is a full #RRGGBB.

```tsx
<ColorInput label="Tag color" value={color} onChange={setColor} />
```

### When to use

- Use a color input to choose the color of something people name themselves, such as a tag, a team or a project.
- Use a [select](#select) or a [segmented switch](#segmented-switch) instead when the colors stand for fixed meanings, such as statuses.

### Do

- Start new items on one of the preset swatches, so most colors come from the same set.
- Store the value as #RRGGBB, the format `value` and `onChange` use.
- Use `hint` to say where the color shows ("Used for the tag and its dot").

### Don't

- Don't use the browser's `<input type="color">`; its picker differs in each browser.
- Don't let a color carry meaning on its own; show the name beside it.
- Don't offer a color input for status or chart colors; those come from the tokens.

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
