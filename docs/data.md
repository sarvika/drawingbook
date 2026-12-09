# Data: donut, bars, bar list

How data is drawn. The library has the chart colors (`chart-1` to `chart-6`, `chart-axis`, `chart-label`, `chart-neutral` in `src/styles/tokens.css`), `BarList`, `Progress`, `Tag` and `Dot` in `src/components/ui.tsx`, and chart motion in `src/styles/base.css`. It has no chart components: charts an app draws itself (with Recharts or SVG) follow the rules below and use the tokens.

## Usage

The library gives the chart colors, `BarList`, `Progress`, `Tag` and `Dot`. Donuts and bar charts are drawn by the app, with Recharts or SVG, following the rules on this page.

### When to use

- Use a donut for shares of one whole with up to six parts, a bar chart for values over time, and a bar list to rank items by one value.
- Use a progress bar instead for one value against a target, and a figure or a stat for a single number.
- Use a table instead when people read or compare exact values across many items, or there are more than six categories.

### Do

- Assign `chart-1` to `chart-6` in order, and fold a seventh category into "Other" (`chart-neutral`).
- Write every value as text: in the legend, the labels or a list.
- Write labels and legends in ink, with a small swatch of the color beside them.
- Put a chart in a `Card` and use the card's loading, empty and error states.
- Make a chart one Tab stop, with the arrow keys moving inside it.

### Don't

- Don't let color alone carry a value; aqua, yellow and magenta are under 3:1 on white.
- Don't cycle the six colors, or give a color two meanings in one chart.
- Don't color text with a data color.
- Don't replay chart motion on refresh, another period or a resize.
- Don't put information only in a tooltip.

## Colors

Six categorical colors, assigned in this order and never cycled. A seventh category folds into "Other" (`chart-neutral`).

| Slot | Token | Color (light) |
|---|---|---|
| 1 | `chart-1` | Indigo `#6444E4` |
| 2 | `chart-2` | Orange `#EB6834` |
| 3 | `chart-3` | Aqua `#1BAF7A` |
| 4 | `chart-4` | Yellow `#EDA100` |
| 5 | `chart-5` | Magenta `#E87BA4` |
| 6 | `chart-6` | Green `#008300` |

The set was run through the palette checker. It passes color strength, separation for red-green color blindness (9.1, where 8 or more is the target) and for normal vision (19.6, where 15 or more is needed). The dark values are in [dark-mode.md](dark-mode.md#charts).

Aqua, yellow and magenta are under 3:1 on white. So every chart also writes its values as text: the legend, the labels and the list. A color alone never carries a value.

Text never wears a data color. Labels and legends use ink; the color is a small swatch beside them. A record's own color (chosen with `ColorInput`) is used as it is, since it identifies that record.

Read the tokens from script as `var(--color-chart-1)`; they are in the `@theme static` block so Tailwind keeps them.

## Donut

For shares of a whole: the total in the middle, the shares as a ring about 20px thick.

- The share is written on the two largest slices.
- Hover, focus or a legend row dims the others; the middle shows that slice's value, share and name instead of a floating tooltip.
- The legend rows (swatch, name, value, share) take focus, so a keyboard user gets the same readout.
- The chart is one image with a text summary of every slice and its value.
- Shares add up to 100 (see [dashboard.md](dashboard.md#percentages-add-up-to-100)).

## Bars

- **Values over time:** one column per period, stacked by series with 2px gaps. Periods with no expected value (weekends, holidays) are shaded. A target is a dark tick or line. Gridlines are solid hairlines. Tab goes to the chart once; the arrow keys, Home and End move between columns; Escape closes the tooltip.
- Bars have a 4px rounded data end and grow from the baseline once when the chart first shows (`.bar-grow`, 420ms).
- `base.css` lets labels drawn outside a Recharts surface show (`.recharts-surface { overflow: visible }`).

## Bar list

```tsx
<BarList
  total={total}
  format={(n) => `$${n.toLocaleString()}`}
  unit="dollars"
  items={regions.map((r) => ({ key: r.id, name: r.name, code: r.code, value: r.sales, color: r.color }))}
/>
```

The name (with a swatch when the item has a `color`, and a short `code` after it), the value and its share on one line, then an 8px bar on the pale track. The bar is as long as the value is against the largest, and never under 2%. The share is of `total`. `format` writes a value (default `toLocaleString`); `unit` names it for screen readers ("1,200 dollars"). Each bar is a progress bar with a name and a text value.

### When to use

- Use a bar list to rank items by one value, such as sales by region, with each value and its share written out.
- Use a [donut](#donut) instead for shares of a whole with up to six parts, and [bars](#bars) for values over time.
- Use a progress bar instead for one value against a target.

### Do

- Sort the items by value, largest first; the list keeps the order it is given.
- Pass `total` so each share is of the whole.
- Pass `format` to write the value with its unit ("$1,200") and `unit` to name it for screen readers ("dollars").
- Give an item a `color` only when it is the record's own color.

### Don't

- Don't use a bar list for values over time; use a bar chart.
- Don't give every item a data color only to tell rows apart; the names do that.
- Don't move the value or the share into a tooltip; they are written on the row.
- Don't use long names that push out the value; use a short `code` after the name for the detail.

## Tags and dots

- **`Tag`:** a named record (a team, a category) with its own color mark. It is plain text, never a pill, never a status and not clickable by itself; see "Badge, chip or tag" in [status.md](status.md). Props: `name`, `code` (in the code face), `color` (`chart-neutral` without one) and `detail` (after the code: "· Northwind"). By default the code sits under the name and both share one left edge.

  ```tsx
  <Tag name="Website" code="WEB" color={team.color} detail="Northwind" />
  <Tag name="Website" code="WEB" color={team.color} layout="inline" size="sm" />
  ```

  | Prop | Effect |
  |---|---|
  | `size` | `sm` (6px dot, 12px text) for dense tables, `md` (8px dot, the default) for rows and lists, `lg` (12px dot, larger code) for a page title, where the name keeps the title's weight |
  | `layout` | `stacked` (the default): the code under the name. `inline`: name and code on one line, for a table cell or a sentence |
  | `mark` | `dot` (the default) or `square`, for records that sit next to people's avatars and should not read as a status dot |
- **`Dot`:** a color mark (`color`, `size`, default 8px, `shape` `circle` or `square`), for a legend or a list row.

### When to use

- Use a `Tag` to name a record with its own color, such as a team or a category, in a row, a cell or a title.
- Use a badge instead for a state or a role, and a chip for a label that can be removed or toggled (see [status.md](status.md)).
- Use `Dot` alone for a legend key or a color mark in a list row.

### Do

- Pass the record's own `color`; without one the mark is `chart-neutral`.
- Use `size="sm"` with `layout="inline"` in dense table cells, and `size="lg"` in a page title.
- Use `mark="square"` when the tag sits next to avatars, so it does not read as a status dot.
- Put a short code in `code` and context, such as the client name, in `detail`.

### Don't

- Don't draw a tag as a pill or give it a status color.
- Don't make a tag a control by itself; wrap it in a link when it opens the record.
- Don't color the name with the record's color; the color is only the mark.

## Tooltip

A white card, 10px corners, 12px text. The value leads (semibold, tabular) and the name follows with a short colored line key. It shows on hover and on keyboard focus, and Escape closes it. Everything in it is also in the legend, the labels or the list, so it only adds convenience.

## Motion

All motion stops under reduced motion. Recharts honors that on its own as long as animation is left on "auto".

| What | Motion |
|---|---|
| Bars on first show | Grow from the baseline, 420ms, a short delay between bars |
| Donut on first show | The ring sweeps in, 500ms |
| After the first moments | Nothing replays on refresh, another period or a resize |
| Hover and focus | Slices dim in about 100ms |
| Bar list | The bar slides in once and glides when the value changes (the shared progress bar, 250ms) |

Never animated: bars morphing between periods, numbers counting in a chart, a pulse on a missing value.

## States

A chart sits in a `Card`, so it uses the card's states: nothing for under 200ms, then placeholders of the chart's own height (`SkeletonShape` `chart` or `donut`); a thin line along the top while refreshing; an empty message with the action; a failed message with Try again.

## Accessibility

- Every chart has a text equivalent: the legend and list for a donut and bar lists, a label on every column of a bar chart.
- A chart is a single Tab stop. The arrow keys move inside it.
- Tooltips appear on focus as well as hover and close with Escape.
- States are shown by fill, label and ring, not by hue alone.
- Where a mark is under 3:1 against white (aqua, yellow, magenta), its value is written beside it.

## Why this design

- Thin bars with a 4px rounded data end, a 2px gap between touching marks and hairline gridlines keep the data the loudest thing on the card.
- Writing the share on the largest slices and the values in the legend follows direct-labeling guidance and keeps color from carrying a value alone (WCAG 1.4.1).
- Recharts' default donut sweeps for 1.5 seconds after a 0.4 second delay; half a second is long enough to read as motion and short enough not to hold up the numbers.
- A chart says what it shows, labels its marks and keeps one meaning per color: when color means the series, a shortfall is shown by a target line and words, not by a second use of color.

## Sources

- Recharts defaults and reduced-motion handling (source): https://github.com/recharts/recharts/tree/main/src
- shadcn/ui charts (tooltip): https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/chart.tsx
- Tremor bar list: https://raw.githubusercontent.com/tremorlabs/tremor/main/src/components/BarList/BarList.tsx
- Non-text contrast (WCAG 1.4.11): https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Use of color (WCAG 1.4.1): https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- Content on hover or focus (WCAG 1.4.13): https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html
- ARIA grid pattern: https://www.w3.org/WAI/ARIA/apg/patterns/grid/
- Skeleton screens (Nielsen Norman Group): https://www.nngroup.com/articles/skeleton-screens/
