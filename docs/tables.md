# Tables

A table lists many records of one kind so a person can scan, compare and act. Two components draw tables: `Table` (with `Tr`, `Td`, `Th`, `SortableTh`) for a plain list whose rows the page writes, and `DataTable` for a list that needs search, column settings, selection, sections or loading more. Code: `src/components/ui.tsx` (`Table`, `Tr`, `Td`, `Th`, `SortableTh`, `LazyFooter`, `Pagination`), `src/components/data-table/DataTable.tsx`, `src/components/data-table/parts.tsx` (`PanelButton`, `CheckBox`, `Switch`) and `src/components/SideScrollArea.tsx`.

## What makes a table look current

Public write-ups of product tables are thin, and the measurements of Linear, Stripe, Attio, Notion, Airtable, Ramp, Mercury and Height are not published, so none is quoted below. The design systems that publish their tables (Carbon, Primer, Atlassian, Zendesk Garden, shadcn, Radix, Supabase, Geist) and the UX sources (Nielsen Norman Group, Pencil & Paper, W3C) agree on the same shape: quiet structure, clear text hierarchy, few colors, and rows that are easy to hit.

A table reads as dated when it has: a full grid of borders, zebra stripes on a short list, a heavy filled header, a loud pill on every row, centered text or numbers, large icons, actions that only appear on hover, and rows that jump when data loads.

## The rules

| # | Rule | Value | Sources |
|---|---|---|---|
| 1 | Lines are hairlines under rows. No vertical lines, no zebra | `1px` `line-soft` under each row; space separates columns | Primer, Zendesk, Setproduct, Linear's refresh note (below) |
| 2 | Even, generous rows. A row with an avatar is about 52px | `DataTable` 52px by default (40 compact, 64 comfortable); `Td` 48px. Edge cells keep 16px | Zendesk (52px with avatar), Carbon (lg 48px), Pencil & Paper (regular 48px), Primer (edge cells 16px) |
| 3 | The header is a soft band: small, sentence case, muted, on a tinted fill. The sorted column is darker | 12px, medium, `muted`; sorted `ink`. A `panel` fill across the full width, no line under it; it stays in view at the top of the window | Primer, Carbon, Zendesk, Setproduct |
| 4 | The sort arrow shows only on the sorted column; on the others it appears on hover or focus | `ArrowDown` 12px; `aria-sort` on the sorted header | Carbon, Primer, W3C sortable table |
| 5 | Two text levels in the first column: the name is strong, the second line is muted | Name 14px medium `ink`; second line 12px `subtle` (`Person` `sub`) | Supabase table demo |
| 6 | Text and dates are left-aligned. Numbers are right-aligned with tabular figures. Never center. A header takes its column's alignment | `align: 'right'` on the column and `numeric` on its `Td` | Primer, Carbon, Zendesk, Pencil & Paper, Atlassian |
| 7 | Status is a small dot with words, not a pill on every row. Color is never alone | `Dot` + text; counts are muted figures after the text. Colors: amber, red, green, gray only | Geist (badge and status dot), WCAG 1.4.1, Setproduct |
| 8 | A bar in a cell is thin and comes with its words | 48px wide, 6px high (`Progress` with `height="h-1.5"`), the words after it ("5 left"); color only when behind | (Not published by any source read; set by the bar rules in [numbers.md](numbers.md#progress-bar)) |
| 9 | Hover is a faint tint. Selected is a stronger tint plus a mark, never color alone. Focus is a ring | One highlight (`accent-soft` at 50% with a 2px `accent` edge) glides to the row under the pointer; selected is an opaque soft accent with a ticked box and `aria-selected`; focus ring `accent` | Carbon (separate hover and selected states), Atlassian, Setproduct, Uxcel |
| 10 | The row action sits in the last column as a quiet icon button, named with its row, and is always visible | `ghost` square button, `aria-label` "Open invoice INV-2041"; faint (60%) at rest, full on hover or focus and always full on touch screens | Carbon (fewer than 3 actions are inline; touch always shows them), Primer, Setproduct |
| 11 | Text stays on one line with an ellipsis and a tooltip only where a column is fixed; otherwise it wraps | The full text is the `title` | Primer, Setproduct, Carbon |
| 12 | A table stays a table on a phone. Drop the least important columns, keep the header, never shrink everything | `DataTable` columns marked `main: false` can be hidden in the Columns menu; a wide table scrolls sideways inside its card | NN/g mobile tables, Primer, Supabase (hide columns on small screens) |
| 13 | Loading is rows of the same shape, so nothing moves when the data arrives | `DataTable` `loading`: six rows of the table's grid; `SkeletonShape variant="table"` for a `Table` | Primer, Carbon |
| 14 | Nothing found is an empty state in place of the rows, with the next step | `Empty` with a "Clear filters" action; `DataTable` shows "No rows match" with Clear search | Primer (Blankslate), Atlassian, Setproduct |
| 15 | Motion: one highlight slides to the row under the pointer (150ms) instead of a color on every row; the sort arrow turns over. No animated sort order | | [motion-loading.md](motion-loading.md#table-rows) |

## Anatomy of a list table

A list table has a quiet sentence-case header, then rows separated by hairlines. A typical row, left to right: the name (an avatar, the name and a muted second line), the status (a dot with words and a count), a thin bar with its words ("3 of 5 paid"), the last change ("Yesterday, 3:02 PM") and the row action (an arrow button).

- The first column is the row's name. It is the button or link that opens the record; the whole row may also open it (`onRowClick`).
- The status dot takes the color of the most urgent state; the words say what it is.
- Small marks (a check, a dot) come with words, not pills.
- Columns that can go are the ones a person needs least; the name, the main figure and the action stay.

## Table

`Table` draws a plain list whose rows the page writes as `Tr` rows of `Td` cells. It has the hairline rows, the sticky headings, the sliding row highlight, sortable headings and lazy loading; search, column settings and selection are in `DataTable`.

```tsx
<Table
  columns={[{ label: 'Customer', sortKey: 'name' }, { label: 'Amount', align: 'right', sortKey: 'amount' }, { label: '' }]}
  sort={sort}
  onSort={toggleSort}
  lazy={50}
>
  {invoices.map((inv) => (
    <Tr key={inv.id}>
      <Td><Person name={inv.customer} sub={inv.company} /></Td>
      <Td numeric>{money(inv.amount)}</Td>
      <Td><IconButton label={`Open invoice ${inv.number}`} icon={ArrowRight} /></Td>
    </Tr>
  ))}
</Table>
```

`Table` props: `columns` (`label`, `align`, `width` as pixels or a CSS length, `sortKey`), `sort` and `onSort` (the headings with a `sortKey` become `SortableTh` buttons), `lazy` (rows drawn at a time, with `LazyFooter`), `fixed` (column widths from the headings, not the content), `footer` (sticks to the bottom of the window under the table, such as `Pagination`), `totals` (a `Tr` of totals at the foot, stuck above the bottom of the window), `pinFirst` (the first column stays in place while a wide table scrolls sideways), `minWidth` (640 by default) and `highlight` (on by default; `false` for a table that is read, not acted on, such as a list of props).

`Td` takes `align` (`left`, `center`, `right`) and `numeric` (right-aligned, with digits of equal width). `Th` is the heading cell of a row, such as the person in a table by month; it takes the same props. Style what a cell holds with `Text`, `Badge` or `Person`: `<Td><Text mono size="xs">{code}</Text></Td>`.

```tsx
<Card flush>
  <Table columns={[{ label: 'Person', width: 224 }, ...MONTHS.map((m) => ({ label: m, align: 'right' as const }))]} minWidth={1100} pinFirst lazy={15} highlight={false}
    totals={<Tr><Th>Total</Th>{MONTHS.map((m, i) => <Td key={m} numeric>{total(i)}</Td>)}</Tr>}>
    {rows.map((r) => (
      <Tr key={r.id}>
        <Th>{r.name}</Th>
        {MONTHS.map((m, i) => <Td key={m} numeric>{r.orders[i]}</Td>)}
      </Tr>
    ))}
  </Table>
</Card>
```

### When to use

- Use `Table` for a list of one kind of record that the page sorts itself and that needs no search, column settings or selection.
- Use `DataTable` instead when the list needs search, hidden or reordered columns, ticked rows, sections, rows under a row or totals.
- Use a list of `Person` rows or a `BarList` instead for a few items in a card, where column headings add nothing.

### Do

- Put the row's name in the first column, as the link or button that opens the record.
- Set `align: 'right'` on columns of numbers, and `numeric` on their `Td`.
- Give the row action an `aria-label` that names its row ("Open invoice INV-2041").
- Pass `lazy` for a long list, so rows are drawn as the end comes near.
- Use `fixed` with a `width` on each column when a long value should not widen its column, and `Text truncate` in its cells.
- Use `pinFirst` and `totals` for a wide table of numbers by period, so the names and the totals stay in view.

### Don't

- Don't center text or numbers.
- Don't add borders between columns, zebra stripes or a hover color on `Tr`; the table draws the hairlines and the highlight.
- Don't put a pill on every row; use a `Dot` with words for status.
- Don't hide the row action until hover; it is faint at rest and always there.

## Hand-built sticky tables

A grid that `Table` and `DataTable` cannot draw, such as an editable sheet or a tree with totals, is written by hand inside `SideScrollArea` and uses the same sticky parts. A pinned first column and a row of totals do not need one: `Table` has `pinFirst` and `totals`.

| Part | What it is |
|---|---|
| `SideScrollArea` | The area of the table. The page is the only scroll area; the table moves sideways in this area, and its bottom (the sideways scrollbar and `footer`) sticks to the bottom of the window |
| `STICKY_HEAD_CELLS` | Classes for a `thead`: its heading cells stick to the top of the window, under the app's header (`--header-h`). Add a background (`[&>tr>th]:bg-panel`) |
| `STICKY_FOOT_CELLS` | Classes for a `tfoot`: its cells stick above the area's sticky bottom (`--table-foot`). Add a background |
| `PINNED`, `PINNED_CLASS` | The style or class of a cell that stays at the left while the table moves sideways. Give the cell a background, and an edge once the table has moved (`group-data-[scrolled]/side:shadow-[inset_-1px_0_0_var(--color-line)]`) |
| `useHeightVar(onto, part, name)` | Keeps the height of `part` (a sticky toolbar) in the CSS variable `name` on `onto`, so the headings can stick under it: `top-[calc(var(--header-h,0px)+var(--grid-tools,0px))]` |
| `useSideScroll`, `SideScrollBar` | The sideways scrolling and its scrollbar, for an area that `SideScrollArea` does not fit |
| `useRowHighlight`, `ROW_BAR` | The highlight that slides from row to row, for rows built from a grid of `div`s |
| `useLazyRows`, `LazyFooter` | Rows drawn in steps as the end of the list comes near, with the "Showing 50 of 120" line |
| `usePageWheel(ref)` | For a sheet with its own scroll area: the wheel over the margins beside it scrolls the sheet |

```tsx
<SideScrollArea footer={<LazyFooter shown={shown} total={rows.length} step={50} more={more} sentinel={sentinel} />}>
  <table className="w-full min-w-[960px] border-collapse">
    <thead className={cx(STICKY_HEAD_CELLS, '[&>tr>th]:bg-panel')}>…</thead>
    <tbody>…</tbody>
    <tfoot className={cx(STICKY_FOOT_CELLS, '[&>tr>td]:bg-panel')}>…</tfoot>
  </table>
</SideScrollArea>
```

### When to use

- Use these parts for a grid whose cells are edited in place, whose columns are days or bands, or whose rows nest with totals.
- Use `Table` or `DataTable` instead for a list of records.

### Do

- Give every sticky cell an opaque background; a see-through cell shows the rows that scroll under it.
- Draw the line under the headings as an inset shadow, as `STICKY_HEAD_CELLS` does; a row's border does not stick with its cells.

### Don't

- Don't give the table its own vertical scroll area unless it is a sheet that must fit the window; the page scrolls and the headings stick.

## Narrowing and arranging

Two controls sit beside the search, because they do different jobs: **Filters** narrows what is in the list (the status, the owner, the dates) and counts what is active on its button; **Sort & group** arranges what is already there (the order, and one list or sections by a key). Sort & group is a panel of checked choices, so the current order is always visible and nothing is counted as a filter. The column headings also sort. See [controls.md](controls.md#sort-and-group-panel) and [page-layout.md](page-layout.md).

## Pagination

`Pagination` is the footer of a table that the server pages: which rows show ("51–100 of 470 rows"), an optional rows-per-page select, and the pages (previous, the first, the last and two on each side of the current one, with "…" for a gap, then next).

```tsx
<Table columns={columns} footer={<Pagination page={page} pageSize={50} total={470} onPage={setPage} sizes={[25, 50, 100]} onPageSize={setPageSize} noun="orders" />}>
  {rows}
</Table>
```

- `page` counts from 1. `noun` names the rows in the count ("of 470 orders").
- Nothing shows when the list fits on the smallest page size.
- The current page is a soft accent button with `aria-current="page"`; the count is a polite live region.
- Use paging when the server pages its list. Use loading more (`lazy`, `infinite`, `onLoadMore`) when people scan a list from the top.

### When to use

- Use `Pagination` when the server returns the list a page at a time and people jump to a part of it.
- Use loading more instead (`Table` `lazy`, `DataTable` `infinite` or `onLoadMore`) when people scan the list from the top.
- Use neither for a list short enough to show in full.

### Do

- Pass it as the table's `footer`, so it sticks to the bottom of the window while the table is in view.
- Set `noun` to what the rows are ("orders", "people").
- Offer `sizes` with `onPageSize` when people need more rows at once, such as 25, 50 and 100.
- Go back to page 1 when a search, a filter or the sort changes.

### Don't

- Don't use `Pagination` and `lazy` or `infinite` on the same table.
- Don't count pages from 0; `page` counts from 1.
- Don't hide `Pagination` yourself for a short list; it shows nothing when the list fits on the smallest page size.

## The data table kit

With every part on, a `DataTable` has, from top to bottom:

1. The toolbar: the search and Filters at the left, Columns at the right. When rows are ticked, the batch bar replaces it ("2 selected", the actions, Select all 320, Cancel).
2. The column headings, which stick to the top of the window, with a check box column first.
3. The rows, which load more as the end comes near.
4. The totals row ("320 people", the sum of each column with a total).
5. The status line ("Showing 40 of 320") with a "Load 40 more" button.

```tsx
<DataTable
  label="People"
  rows={people}
  rowId={(p) => p.id}
  columns={[
    { key: 'name', header: 'Name', width: 240, cell: (p) => <Person name={p.name} sub={p.role} />, sortValue: (p) => p.name, searchText: (p) => p.name },
    { key: 'team', header: 'Team', main: false, cell: (p) => p.team, sortValue: (p) => p.team },
    { key: 'orders', header: 'Orders', align: 'right', cell: (p) => p.orders, sortValue: (p) => p.orders, total: (rows) => sum(rows, 'orders') },
  ]}
  search={{ value: q, onChange: setQ, placeholder: 'Search people' }}
  columnsMenu
  infinite
  storageKey="people"
/>
```

Every part is a switch. A screen turns on only what it needs; the rest costs nothing. The look is hairline rows under a quiet heading, with one soft-accent highlight (and a left edge) that slides from row to row under the pointer or the arrow keys. The row action is faint at rest and slides in to full strength on hover or focus (and is always full on touch screens), so it can always be found.

| Part | How to turn it on | What it does |
|---|---|---|
| Columns | `columns`: `key`, `header`, `cell(row, { density })`, `width` (160 by default), `minWidth`, `align` | A column is main (always shown) unless it says `main: false`; `hidden: true` starts an optional column hidden |
| Sort | `sortValue` on a column (`sortable: false` turns it off) | The heading sorts: ascending, descending, off. The arrow turns over (200ms); `aria-sort` |
| Search | `search={{ value, onChange, searches, placeholder }}` | The table filters by the `searchText` of its columns, every word must match; the field is the library's `SearchInput` and shows "2 of 320" |
| Toolbar slots | `toolbar`, `chips`, `actions` | More controls after the search (a Filters button), the filter chips under the toolbar, and the right end (Export) |
| Columns menu | `columnsMenu` | A panel (288px) to hide optional columns (a switch), lock icons on the main ones, arrows to reorder, Reset; a badge counts hidden columns |
| Density | `density` | A Row height menu (216px): Compact 40px, Default 52px, Comfortable 64px; the cell gets `density` to size its avatar or hide a second line |
| Resize | `resizable` | Drag the edge of a heading (it widens to a line on hover); arrow keys on the edge move it 10px; double-click resets; each column has a minimum |
| Reorder | `reorderable` | Drag a heading; a line shows where it will land. The Columns menu has up and down arrows for the keyboard |
| Selection | `selectable`, `bulkActions(selected, clear)` | A check box column with a three-state header; Shift-click ticks a range; the batch bar replaces the toolbar ("2 selected", the actions, Select all N, Cancel); Escape clears |
| Scrolling | `maxHeight` | Without it the page is the only scroll area: the toolbar sticks to the top of the window with the column headings under it, and the totals, the sideways scrollbar and the status line stick to its bottom. A table wider than its card moves sideways by a sideways wheel or trackpad swipe, Shift and the wheel, its scrollbar, or focus moving beside it. With `maxHeight` the body scrolls in its own area instead. `Table` follows the same rule through `SideScrollArea`, which any hand-built wide grid can use |
| Sticky | `stickyFirst` | The first column stays in view when the table scrolls sideways, with a soft edge once it has scrolled |
| Totals | `totals` and `total` on columns | A footer row that stays in view at the bottom of the window |
| Infinite loading | `infinite` (`true` for 40, or a number: rows at a time) | More rows are drawn as the end nears (240px early); a line says "Showing 40 of 320" and a "Load 40 more" button does the same for the keyboard; "End of the list" at the end. Without it every row is drawn |
| Lazy loading of a plain list | `Table` `lazy={50}` (rows as children) | The same load-more as `infinite`, for a list that is not a `DataTable`. `LazyFooter` draws the footer of a hand-built list |
| Lazy loading from a server | `onLoadMore`, `hasMore`, `loadingMore`, `totalCount` (instead of `infinite`) | The table asks for the next chunk when the end nears (or "Load more" is pressed); the caller adds it to `rows`. Three placeholder rows show while it is fetched, the button shows its spinner, and the footer reads "Showing 80 of 5,000". Search and sort work on the rows loaded so far, so a screen with a server search passes its own |
| Sort kept by the page | `sort`, `onSort` | For a page that keeps its sort in its address: the table shows the sort and asks the page to change it by the column key; it does not sort the rows itself |
| Sections | `group` | A heading row starts each run of rows with the same key, with its label and the number of rows in the section (also the ones not drawn yet). The table keeps the caller's order, so the caller sorts by section first. With `collapsibleSections` a click on the heading folds the section; with `totals` the heading then shows the section's totals under the columns, and `sectionCount` names the count ("3 people"). A folded section does not count against `infinite` |
| Rows under a row | `expandable` (`rows`, `label`) | A row with rows under it gets a chevron button in its first cell ("Show Ada Lovelace's orders"); the rows under it start folded and are drawn indented below it, not sorted, ticked or counted. A search matches a row by its own text or a row under it, and opens it to show the rows that match. Right opens the row the keyboard is on, Left folds it (or goes back up from a row under it) |
| Folding kept by the page | `fold` (`sections`, `onSections`, `rows`, `onRows`) | The page keeps the folded sections and open rows, so `SortGroup`'s `sections` (Fold all, Unfold all, Shift+↑ and Shift+↓) folds and opens them all |
| Row actions | `rowActions` | The last column: one visible action and a menu |
| Row click | `onRowClick` | The row opens; Enter does the same from the keyboard |
| Remembered settings | `storageKey` | Hidden columns, their order and widths and the density are kept per table in this browser (`drawingbook.table.<key>`); Reset columns returns to the default |
| States | `loading`, `error`, `onRetry`, `empty` | Loading is six rows of the same shape; an error with a retry; "No rows match" with Clear search, or `empty` |

### Smoothness

The highlight is moved straight on its element by a transform, not through React state, so a mouse move renders nothing again and the glide runs on the graphics card. The scroll handler changes state only when one of its two flags (scrolled down, scrolled sideways) really changes, not on every scroll event. `Table` and `DataTable` share the same highlight code.

### Keyboard

Tab to the table, then ↑ and ↓ move between rows (a long list loads more as you go), Home and End jump, Enter opens the row, Space ticks it (Shift extends the range), Escape clears the selection. In the heading, Tab reaches each sort button and, with `resizable`, each edge, which the arrow keys resize. Keys pressed in a field, a button, a link, a check box or a switch inside a row are left to that control.

### Where it applies

`Table`, `Tr` and `Td` and the `DataTable` kit all have the hairline rows and the sliding highlight; their rows have no hover color of their own. A screen moves from `Table` to `DataTable` when it needs a part above.

### Why

Toolbar above the table with a batch bar that replaces it, and a three-state header check box ([Carbon](https://carbondesignsystem.com/components/data-table/usage/)); row heights the user can change ([SAP Fiori](https://www.sap.com/design-system/btp/dna-design/floorplans/table/usage), [Dynatrace](https://developer.dynatrace.com/design/components/tables/DataTable/usage/), [Mirakl](https://design.mirakl.com/components/datatable)); at most three row actions and a menu for the rest ([SBB](https://digital.sbb.ch/en/design-system/lean/components/table)); more rows as you scroll for a long list, with a button as well ([NN/g](https://www.nngroup.com/articles/alternatives-pagination-listing-pages/), [Baymard](https://baymard.com/blog/external-load-more-vs-pagination-vs-infinite-scrolling)). No source was found for hiding columns; it is common practice. `infinite` and `lazy` load more in the browser over rows already received; a list of thousands of rows needs `onLoadMore` or `Pagination` with paging on the server.

### When to use

- Use `DataTable` for a list that needs one or more of its parts: search, column settings, density, selection with batch actions, sections, rows under a row, totals or loading more.
- Use `Table` instead for a short plain list that needs none of them.
- Use `onLoadMore` or `Pagination` instead of `infinite` when the list has thousands of rows and the server pages it.

### Do

- Turn on only the parts the screen needs; each one is a prop.
- Give the table a `label`; it names the grid for screen readers.
- Mark the columns a person can do without `main: false`, so the Columns menu can hide them; keep the name, the main figure and the action main.
- Give each table its own `storageKey`, so hidden columns, order, widths and density are kept per table.
- Sort the rows by section first when using `group`; the table keeps the caller's order.

### Don't

- Don't put a dropdown or switch for filtering in `toolbar`; filters go in a Filters button, with the chips in `chips`.
- Don't turn on `selectable` without `bulkActions`; ticked rows need something to act on.
- Don't add buttons of your own to the cells of a row; use `rowActions`, which shows one action and puts the rest in a menu.
- Don't set `maxHeight` unless the table must scroll in its own area; without it the page scrolls and the toolbar and headings stick.

## Accessibility

- Both components draw a native `<table>` with `<th scope="col">` headings (W3C ARIA Authoring Practices). `DataTable` adds `role="grid"` with the table's `label`, `aria-rowcount` and `aria-selected` on ticked rows, and its focus area is named "…: arrow keys move between rows".
- Sorting is a button inside the header cell ("Sort by Amount"). The sorted column says so with `aria-sort`; the arrow is also drawn as an icon so it survives high-contrast mode.
- Every target is at least 24 by 24px (WCAG 2.2 target size, 2.5.8); the row action is 40px; on a phone it stays 40px.
- Status is never color alone: each has words.
- The batch bar is a `toolbar` named "Actions on the selected rows"; the count of selected rows is a polite live region.

## Not verified

- The exact row heights, header styles and status styling of Linear, Stripe, Attio, Notion, Airtable, Ramp, Mercury, Height and Raycast: no public source found.
- How those products draw progress bars in a cell.
- Whether an empty cell shows a dash (Geist) or stays blank (Primer): the two disagree. This library shows a dash because a blank cell reads as a loading fault.
- Material 3, Salesforce Lightning, Spectrum's design page, Polaris index table and Refactoring UI could not be read; nothing is claimed from them.
- Sticky headers: recommended by NN/g and Pencil & Paper for a table that scrolls inside its own box. These tables scroll with the page and keep their headings stuck to the top of the window.

## Sources

- GitHub Primer DataTable: https://primer.style/product/components/data-table/guidelines/ and its stylesheet https://raw.githubusercontent.com/primer/react/main/packages/react/src/DataTable/Table.module.css
- IBM Carbon data table (usage, style): https://carbondesignsystem.com/components/data-table/usage/ and https://carbondesignsystem.com/components/data-table/style/
- Atlassian dynamic table: https://atlassian.design/components/dynamic-table/examples
- Zendesk Garden, basic table formatting: https://garden.zendesk.com/patterns/tables/basic-formatting
- Vercel Geist table and badge: https://vercel.com/geist/table and https://vercel.com/geist/badge
- shadcn/ui data table: https://ui.shadcn.com/docs/components/data-table
- Radix Themes table: https://www.radix-ui.com/themes/docs/components/table
- Supabase design system table: https://supabase.com/design-system/docs/components/table
- Nielsen Norman Group: https://www.nngroup.com/articles/data-tables/ and https://www.nngroup.com/articles/mobile-tables/
- Pencil & Paper, enterprise data tables: https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables
- Setproduct, data table UI design: https://www.setproduct.com/blog/data-table-ui-design
- Uxcel, tables: https://uxcel.com/lessons/tables-152
- Linear, the design refresh (fewer separators, softer dividers, smaller icons): https://linear.app/now/behind-the-latest-design-refresh
- Smashing Magazine, accessible responsive tables: https://www.smashingmagazine.com/2022/12/accessible-front-end-patterns-responsive-tables-part1/
- W3C: table pattern https://www.w3.org/WAI/ARIA/apg/patterns/table/ , sortable table https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/ , tables tutorial https://www.w3.org/WAI/tutorials/tables/ , use of color https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html , target size https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
