# Page layout: where each control sits

Every list page puts the same controls in the same three zones. A person who has used one list page finds everything on the next.

## Usage

A list page has, from top to bottom:

1. The page header: the title and description at the left, the page actions at the right (zone 2, such as Chart and Export), and the scope controls under the title (zone 1, such as the month and the region).
2. The figures, if the page has them.
3. The card: the toolbar (zone 3: Search at the left; Filters, Sort & group and Columns at the right), the filter chips under it, then the rows.

### When to use

- Use this layout for every page whose main content is a list or table of records.
- Use the [dashboard](dashboard.md) pattern instead for a home page made of several cards with different jobs.
- Use [List with a details pane](#list-with-a-details-pane) when people work through the items one at a time.

### Do

- Put controls that change the whole page (the month, the team, the region) in `PageHeader` `filters`.
- Put actions on the whole page, every export included, in `PageHeader` `actions`.
- Keep the toolbar order: Search at the left, then Filters, Sort & group and Columns at the right.
- Show active filters as chips under the toolbar (`FilterChips`).

### Don't

- Don't put a dropdown or switch for filtering in the toolbar; it goes in Filters.
- Don't put Export inside the table card.
- Don't put the page's scope controls (the month, the team) in the card; they change more than the rows.
- Don't move a control to another zone on one page; the exceptions below are the only ones.

## Zone 1: what the page is about (header, under the title, left)

The scope of the whole page: the month, the period, the team, the account or the region. It is in the page header, not in the card, because it changes everything on the page (the figures, the charts and the list), not only the rows.

- `PageHeader` `filters`: `MonthTabs` or `DateRangeControl`, then a `Select` for the team, account or region. These controls sit on the page background, so they get a solid field (the surface color with a hairline and the small pill shadow, like the toolbar buttons) and never look see-through. The `page-scope-row` class on the row does this for `.month-pill` and for any `Select`; `PageHeader` adds it to its `filters` row, and a custom row of scope controls adds the same class.
- Examples: a report (month), an order list (period), a team's page (team).

## Zone 2: what you can do on the page (header, right)

Actions of the whole page (`PageHeader` `actions`): create something (Add person, New order), every export (Export, with the download icon) and views that open over the page (a chart in a dialog). Where there is a choice of format, it comes after Export (a `MenuButton`: Download Excel, Download CSV). Export is never inside the table card. On a tabbed page the create actions are in the header of the tab's card, because they belong to the tab.

## Zone 3: how to narrow the list (card toolbar, above the rows)

The search is at the left edge of the card. The tools that shape the list are at the right edge, in this order:

1. **Search** (`SearchInput`), left.
2. **Filters** (`FiltersMenu`), right: every filter of the list, see [controls.md](controls.md#filters). The filters that are on show as chips under the toolbar (`FilterChips`).
3. **Sort & group** (`SortGroup`), right, where the list has an order and a grouping.
4. **Columns** on a table (`DataTable` `columnsMenu`), right, last.

A toolbar never holds a dropdown or a switch of its own for filtering; those go in Filters. In a `DataTable` the search is `search`, Filters goes in `toolbar`, Sort & group in `actions` and the chips in `chips`.

## Exceptions, on purpose

- **Tabs and view switches** (Week / Month, Chart / Table) are above the toolbar, in their own row or in the header: they change the whole view.
- **An editable grid's own add action** stays in the grid's toolbar, after Filters: it belongs to the grid, which may be used on more than one page.
- **Preferences** such as "Opens in" stay at the right of the toolbar.
- **A tab without a header of its own** keeps its scope controls (a year, an account) in its card.
- **Dense tool pages** (a spreadsheet-like planner) use one compact row for the title and the scope.

## List with a details pane

A list where a person works through items one at a time (people, orders, requests) opens an item's details beside the list instead of on another page. The list card has the scope controls and the toolbar at the top, the table in the middle, and a hint bar at the foot with the keys at the left ("J K move", "Esc close", "? shortcuts") and the legend of the priority marks at the right.

- **Cards.** With nothing open, the toolbar and the table are one card. With an item open, the list and the details are two cards, with space between them and no lines inside a card to split areas.
- **Wide screens (1280px and up).** The table turns into a list of names about 18rem wide (the status dot, the avatar, the name and a second line; sections stay when the list is grouped), and the details take the rest of the row as a card of their own: `SidePanel` `mode="inline"`, which stays in view while the page scrolls. Escape, the close button or a click on the selected name brings the table back.
- **Narrower screens.** The table stays and the details are a sheet from the right (`SidePanel` `mode="sheet"`) with the same blocks in one column.
- **Moving.** J or ↓ opens the next item (J also opens the first), K or ↑ the previous; the arrows only count once an item is open, so the page still scrolls. The panel's up and down arrows do the same. A key that needs an open item, pressed with nothing open, shows a short message ("Open a person first: press J, or click a row") instead of doing nothing.
- **Figures above the list** either inform (`Stat` cards, `StatCells`) or filter (`SummaryBar`), not both on one page. Counts that narrow the list live on the filter pills (`n`), so nothing is shown twice.
- **Search** finds an item by every word typed, across the columns it names ("Search people, teams, roles"), and shows how many match ("2 of 9").
- **Long lists load lazily and the toolbar sticks.** The page is the only scroll area: the toolbar and the column headings stay at the top of the window while the rows pass under them, and "Showing 100 of 509" with a "Load 50 more" button sits under the list (`Table` `lazy`, `DataTable` `infinite`). A search, a filter or a sort starts again from the first rows.
- **A hint bar** at the foot of the list card shows only the keys that work now, and every key in it is also a button; the full list is the shortcuts dialog (`useShortcutGroup`).

The details pane:

- **Header.** The name, large, with a status chip (`Badge`). The main action is in the header so it stays in view while the content scrolls (`SidePanel` `actions`); the rest are behind one ⋯ menu (`MenuButton` `iconOnly`). On a narrow pane the actions sit on a second line; from 46rem they sit beside the name.
- **Content.** On a narrow pane one column; two columns from 44rem (a summary on the left that stays in view, the items to act on at the right).
- **What needs attention.** One folded line per kind, most urgent first: a priority dot, the name, how many, and one sentence. A click opens what is inside; the actions on the whole kind are behind one ⋯ menu, so rows carry no buttons of their own. When nothing needs attention, one calm line says so.
- **History.** Folded at the end: changes made by others (who, what, before and after, the exact time) and dismissed items (each with Restore).
- **Type and lines.** Titles are one size (14px, semibold, `ink`) and blocks are separated by space; there are no vertical lines. The header line shows only once the content has scrolled under it.

### Why this shape

- Review tools sort exceptions into a few kinds and show them gone when fixed, and incident tools group repeats so a group is handled once ([incident.io](https://docs.incident.io/alerts/grouping-alerts), [Sentry](https://docs.sentry.io/concepts/data-management/event-grouping/)). Many rows of one kind become one line.
- What shows first signals what matters, so the secondary content is folded ([Nielsen Norman Group](https://www.nngroup.com/alertbox/progressive-disclosure.html)). Folded lines scale better than tabs when the number of kinds varies ([Microsoft](https://msdn.Microsoft.com/en-us/library/windows/desktop/dn742409(v=vs.85).aspx)), and the same guidance warns against controls that appear only on hover, so the row actions are a visible ⋯ menu.
