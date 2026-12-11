# Numbers: stat block, cell strip, big figure, progress bar

How a figure and how far along something is are shown. Defined in `src/components/ui.tsx` (`Figure`, `Stat`, `StatArea`, `StatColumns`, `StatSegments`, `StatDots`, `StatCells`, `Progress`, `ProgressNote`), `src/components/SummaryBar.tsx`, `src/components/DateRangeControl.tsx` and `src/lib/format.ts`, with the motion in `src/styles/base.css`.

## Parts

| Part | Use |
|---|---|
| `Figure` | A figure with its unit. `size="hero"` is the one big number of a screen |
| `Stat` | A card with a label, a figure and one note line. Can link (`to`) or filter (`onClick`) |
| `StatCells` | Several related figures in one card, side by side, with no lines between them |
| `SummaryBar` | The figures at the top of a list in one bordered bar; each one filters the list |
| `Progress` | A bar from 0 to 1, with an optional tick (`marker`) and a status (`state`) |
| `ProgressNote` | The words under a bar: the status with an icon on the left, a detail on the right |

## Figure

Semibold with tabular figures, so digits keep their width. The unit (`unit`: "%", "people", "kg") is smaller, muted and on the same baseline. A one-letter unit sits against the number with no space ("40%", "12k"); a longer unit keeps a space ("12 people").

| Size | Token | Use |
|---|---|---|
| `small` | `text-xl` 20px, unit `text-lg` 16px | Compact stat blocks |
| `stat` (default) | `text-3xl` 32px, unit `text-lg` 16px | Stat blocks and cell strips |
| `hero` | `text-display` 44px, unit `text-lg` | The one big number on a screen |

A number counts up to its value in 700ms the first time it shows and again when it changes (ease-out), keeping its prefix, grouping, decimals and suffix ("$1,490.50"). Text that is not a number fades in. Screen readers get the final value at once, and with reduced motion the value just shows.

Write a figure with a fixed number of decimals where values are compared ("17.0", "4.5"), so a column of them lines up.

### When to use

- Use `Figure` to write a number with its unit in a stat, a card or a header.
- Use `size="hero"` for the one big number of a screen.
- Use a [stat block](#stat-block) instead when the number needs a label and a note.

### Do

- Pass the unit in `unit`, not in `value`, so it is smaller and muted.
- Pass `value` as formatted text ("$1,490.50", "1,204"); the count-up keeps the formatting.
- Use a fixed number of decimals where values are compared ("17.0", "4.5").
- Use `small` in compact stat blocks and `stat` elsewhere.

### Don't

- Don't use more than one `hero` figure on a screen.
- Don't let the figure's color carry a status alone; say it in words beside it.
- Don't write a long phrase as the unit; keep it to a symbol or a word ("%", "k", "people").
- Don't add your own count-up or fade; `Figure` animates and honors reduced motion.

## Stat block

```tsx
<Stat icon={ShoppingCart} label="Orders" value="1,204" note="38 customers · 6 regions" />
<Stat label="Without a price" value="12" tone="warn" note="Not in the total" />
<Stat icon={TrendingUp} label="Collected" value="87" unit="%" note="$12,400 still to collect" bottom={<StatArea data={[38, 52, 61, 74, 87]} />} />
<Stat icon={Users} highlight="warn" label="Need attention" value="8 of 9" note="1 done" graph={<StatSegments total={9} done={1} />} />
```

- A raised card with a 1px `line` border: the label at the top left, an icon chip (32px, rounded) at the top right, then the figure, an optional bar, and the note line (12px).
- `icon` puts the chip at the top right. It is the accent color, or the color of `highlight` (`good`, `warn`, `bad`), which also colors the figure and the bar. On hover the chip tilts 6 degrees and grows 10% (a spring, 300ms).
- `delta` adds a change under the note (green with a rising arrow, red with a falling one when `down`).
- A card can carry one graph, in the form that fits the figure. Draw only from data the app has; never invent a history.
  - `graph` (between figure and note): `StatSegments` (one segment per item, the first `done` filled) or `StatDots` (one dot per day, gone days gray, days left as accent rings).
  - `side` (right of the figure): `StatColumns` (one column per item; the last is the strong one). It is 56px wide by default; `width` and `height` take pixels.
  - `bottom` (edge to edge under the note): `StatArea` (a line with a soft area; draws itself in once, 1.1s).
  - Graphs grow in once when the card shows (columns 500ms, segments and dots a few ms apart). They are decoration: the figure and the note carry the numbers.
- With `progress` (0 to 1), a bar fills from empty when the card shows; it turns green at 1.
- `tone` is `warn`, `good` or `bad`. Without `highlight` the figure stays ink. The note takes the color, an icon and its words, so status never depends on color alone.
- Every card lifts 2px on hover. With `to`, the whole card is one link and shows an arrow on hover; a press shrinks it a little. With `onClick`, it is a toggle button (`active` marks it, `aria-pressed`). With `onClick` and `opens`, the card opens a dialog: it shows the arrow like a link and is not a toggle.
- `loading`: nothing for 300ms; then a gray figure and note of the same size, kept at least 400ms. The card keeps its height.
- `compact`: a smaller card (a 20px figure, a 24px chip, no graphs), for a page that shows the figures beside something else.

### When to use

- Use a `Stat` card for one key figure with a label and a note, alone or in a row of cards on a dashboard.
- Use `StatCells` ([cell strip](#cell-strip)) inside a `Card` for two to four related figures, instead of a row of separate cards.
- Use a [summary bar](#summary-bar) instead when the figures filter the list below them.

### Do

- Write a note that explains the figure ("38 customers · 6 regions", "Not in the total").
- Set `to` when the card leads to a page, and `onClick` with `active` when it filters the page.
- Pair `tone` with words in the note, so a status does not depend on color.
- Pass `loading` while the value is not known, so the card keeps its height.
- Use `compact` when the figures share the page with something else.

### Don't

- Don't put more than one graph (`graph`, `side` or `bottom`) on a card.
- Don't draw a graph from data the app does not have; never invent a history.
- Don't color a trend by its direction when down is good; color it by good or bad.
- Don't use `StatCells` outside a `Card`.

## Cell strip

```tsx
<Card flush>
  <StatCells columns={3} items={[
    { key: 'orders', label: 'Orders', value: 42, to: '/orders' },
    { key: 'paid', label: 'Paid in full', value: 33, tone: 'good', note: 'No balance left' },
    { key: 'late', label: 'Overdue', value: 4, tone: 'warn', note: 'Past the due date' },
  ]} />
</Card>
```

Two, three or four columns (two on a phone). Space separates the cells. A cell with `to` is a link with a hover tint.

## Summary bar

```tsx
<SummaryBar label="Orders" items={[
  { key: 'open', label: 'Open', value: 9, note: 'Waiting to ship', tone: 'warn', active: show === 'open', onClick: () => setShow('open') },
  { key: 'shipped', label: 'Shipped', value: 30, note: 'This month', active: show === 'shipped', onClick: () => setShow('shipped') },
  { key: 'returned', label: 'Returned', value: 3, note: 'This month', active: show === 'returned', onClick: () => setShow('returned') },
]} />
```

One bordered bar instead of separate cards, with hairline dividers drawn by the gaps. Each figure is a button that filters the list below (`aria-pressed`); the chosen one has a soft accent fill and a 2px accent line along its bottom. `tone` colors the number (`warn` amber, `good` green). Two columns on a phone, all in one row from the `lg` width. Use it when the figures filter the list; use `Stat` cards or `StatCells` when they only inform.

### When to use

- Use a summary bar for the three or four figures at the top of a list when each one filters it.
- Use `Stat` cards or `StatCells` instead when the figures only inform.

### Do

- Give each item a `note` that says what it counts ("Waiting to ship", "This month").
- Mark the chosen item with `active` and filter the list in `onClick`.
- Set `label` to name the bar for screen readers ("Orders"); the default is "Summary".
- Use `tone` (`warn`, `good`) only when the note says why.

### Don't

- Don't use a summary bar for figures that do not filter anything.
- Don't give it fewer than three or more than four items.
- Don't place it away from the list it filters.

## Progress bar

- Track: pale accent (`track`, `#DDD6FF`), fully rounded. `size` sets the height: `sm` 6px for a bar in a table row, `md` 8px (default), `lg` 12px.
- Fill: accent by default. `state="warn"` amber, `"ok"` green, `"bad"` red. `color` uses a data color instead.
- Tick (`marker`, 0 to 1): a 2px line in `inverse` with an edge in the surface color, 3px taller than the bar at both ends. It shows on the fill and on the track. Use it for "expected by today".
- Words: always write the status next to the bar with `ProgressNote`: "Behind by 4", "Complete", "Over by 6".

```tsx
<Progress value={0.4} marker={0.5} state="warn" label="Orders shipped this week" valueText="17 of 40 orders; 20 expected by today" />
<ProgressNote state="warn" detail="17 of 40">Behind by 3</ProgressNote>
```

| State | Fill | Words |
|---|---|---|
| Behind the tick | Amber | Triangle icon, "Behind by ..." |
| On pace | Accent | "On pace" |
| Complete | Green | Check icon, "Complete" |
| Over target | Red | Cross icon, "Over by ..." |

Contrast of the fill against the track: accent 4.6:1, red 4.9:1, green 4.2:1, amber 3.7:1 (3:1 is required).

### Bar motion

- The fill slides in once when the bar first shows, and glides when the value changes: 250ms, `cubic-bezier(0.4, 0, 0.6, 1)`, using a transform in a clipped track (no layout cost).
- The color changes in the same transition.
- Under reduced motion the bar jumps to its value.

### When to use

- Use a progress bar for how far one value is toward a target, such as orders shipped this week.
- Add `marker` when there is an expected point, such as "expected by today".
- Use a [bar list](data.md#bar-list) instead to compare several items, and a spinner or a skeleton for loading.

### Do

- Write the status next to the bar with `ProgressNote` ("Behind by 4", "Complete").
- Give `label` and `valueText` ("17 of 40 orders; 20 expected by today").
- Set `state` from the value against the tick: `warn` behind, `ok` complete, `bad` over target.
- Pass a smaller height class for a bar in a table row.

### Don't

- Don't show the status by the fill color alone.
- Don't put the value only in a tooltip.
- Don't use `color` to show a status; use `state`.
- Don't use a progress bar for a page or data that is loading.

## Dates and times

`src/lib/format.ts` (and `rangeText` in `src/components/DateRangeControl.tsx`) write dates the same way everywhere:

| Helper | Gives |
|---|---|
| `shortDate(iso)` | "24 Nov 2026"; "—" for none |
| `dayLabel(iso)` | "Tue 24 Nov" |
| `dateRange(start, end)` | "1 Jan 2026 – 31 Mar 2026", or "1 Jan 2026 – open" without an end |
| `rangeText(from, to)` | "1–31 Oct 2026", "28 Sep – 4 Oct 2026": the parts both dates share are written once |
| `stamp(iso)` | A moment in the local zone, in 12-hour time: "Today, 4:12 PM", "Yesterday, 6:40 PM", "Mon 24 Nov, 11:05 AM", "24 Nov 2025, 9:30 AM" |
| `stampLong(iso)` | The full line for a tooltip: "Monday, 24 November 2026 at 4:12:07 PM" |
| `monthLabel(key)`, `monthKey(date)`, `currentMonth()`, `prevMonth`, `nextMonth`, `lastMonths(n)` | Months as yyyy-MM keys and as "November 2026" |
| `today()`, `isoDate(date)` | yyyy-MM-dd |
| `initials(name)` | Up to two capital letters |

A "last updated" column shows the exact time (`stamp`) with the full line and the relative time in its tooltip, not a relative time alone ([GitLab](https://design.gitlab.com/content/date-and-time), [Primer](https://primer.style/product/components/relative-time/guidelines)).

## Accessibility

- A bar has `role="progressbar"`, a name (`label`), 0 to 100, and a text value (`valueText`, for example "17 of 40 orders; 20 expected by today"). The tick has no native description, so the text value and the visible words carry it.
- The status is written in words and shown by an icon, never by color alone.
- Tooltips are not the only place a value appears. Values are always written beside the bar.
- A trend where "down" is good (fewer open complaints) is colored by good or bad, not by direction, and the words say which.
- Figures use tabular digits. Labels and notes pass 4.5:1 (`subtle` on white is 5.28:1).

## Why this design

- A muted unit beside a large figure keeps the number the loudest thing without losing its meaning. shadcn/ui's dashboard uses 30px semibold tabular figures; this uses 32px.
- Carbon pairs status color with an icon and a message, never color alone. It puts the label above the bar and helper text beside it.
- Transform-based fills (Material, Radix, shadcn) avoid layout work. Material's value change takes 250ms; Radix's 120ms.
- The count-up is short (700ms) and ease-out, so a figure is readable within a moment. Reduced motion shows the final value.

## Sources

- shadcn/ui dashboard cards: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/section-cards.tsx
- shadcn/ui progress: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/progress.tsx
- Tremor progress bar: https://raw.githubusercontent.com/tremorlabs/tremor/main/src/components/ProgressBar/ProgressBar.tsx
- Carbon progress bar: https://carbondesignsystem.com/components/progress-bar/usage/
- Primer progress bar: https://primer.style/components/progress-bar
- Material linear progress: https://raw.githubusercontent.com/material-components/material-web/main/progress/internal/_linear-progress.scss
- Radix Themes progress: https://raw.githubusercontent.com/radix-ui/themes/main/packages/radix-ui-themes/src/components/progress.css
- Response times (Nielsen Norman Group): https://www.nngroup.com/articles/response-times-3-important-limits/
- Non-text contrast (WCAG 1.4.11): https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Use of color (WCAG 1.4.1): https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
