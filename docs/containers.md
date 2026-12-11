# Containers: card, page header, section heading

The frames that hold a page's content. Defined in `src/components/ui.tsx` (`Card`, `PageHeader`, `SectionHeading`, `Collapse`, `Modal`), `src/components/Breadcrumbs.tsx` and `src/components/SidePanel.tsx`, with the motion in `src/styles/base.css`.

## Card

A white, raised panel on the tinted page background. No border line: a faint edge, a close shadow and a long soft shadow (`shadow-card`) separate it from the page. Corners are 16px (`rounded-float`).

| Part | Rule |
|---|---|
| Header | Optional (`title`, `note`, `icon`, `actions`). Icon, title (14px semibold), note (12px `subtle`) and actions on the right. No divider line. Padding 20px sides, 16px top |
| Body | 20px padding (`padding` changes it, in steps of 4px; `paddingY` changes only the top and bottom, such as 8px to sit the body close under the title). `flush` removes it, for tables that run edge to edge |
| Height | `grow` makes the card take the free space of the flex row or column around it, and its body fill the card, for a card beside a panel in a frame |
| Footer | `footer`: buttons or links for the whole card, right-aligned on a `panel` band with a `line-soft` rule above it, as in a dialog |
| Outline | `variant="outline"`: a 1px `line` edge and no shadow, for a card inside a card, a panel or a dialog |
| Sections | `divided` makes each child of the body a section with the body's padding, and a `line` rule runs edge to edge between sections. With `flush` the sections have no padding |
| Table inside a card | The table's own header row (a `panel` band) separates it from the card header; see [tables.md](tables.md) |
| Clickable card | One real link covers the card (class `lift`). Buttons inside stay separately clickable |

```tsx
<Card title="Invoices" note="November 2026" actions={<Button size="sm" variant="primary">New invoice</Button>} flush>
  <DataTable label="Invoices" columns={columns} rows={invoices} rowId={(r) => r.id} />
</Card>
```

A card with a footer, and an outline card inside it:

```tsx
<Card title="Order 1042" footer={<><Button>Cancel order</Button><Button variant="primary">Ship order</Button></>}>
  <Card variant="outline" padding={3}><FieldList items={[{ label: 'Invoice', value: 'INV-2207' }]} /></Card>
</Card>
```

A card with sections, such as a record's summary, its items and its totals:

```tsx
<Card title="Order 1042" divided>
  <FieldList items={[{ label: 'Customer', value: 'Northwind' }, { label: 'Placed', value: 'March 3' }]} />
  <BarList items={items} total={12} />
  <Stack direction="row" justify="between"><span>Total</span><span>$1,240.00</span></Stack>
</Card>
```

A hand-built panel uses the same look with `rounded-float bg-surface shadow-card`.

### Loading, refresh, error

| Prop | Use | Behavior |
|---|---|---|
| `loading` + `skeleton` | The first load, with nothing to show yet | Nothing for 200ms. Then gray blocks (`skeleton`, or three default lines), kept at least 400ms. Header and buttons stay visible |
| `fetching` | A refresh while data is on screen | The data stays. After 1 second a 2px line runs along the top edge. Nothing is dimmed |
| `error` + `onRetry` | The load failed | The message and a "Try again" button replace the body (`ErrorState compact`). The card keeps its place |

The card is marked `aria-busy` while loading.

### When to use

- Use a card to group the content of one topic on a page: a table, a chart, the facts of a record.
- Use a [side panel](#side-panel) instead for the details of a row chosen in a list.
- Use a [dialog](#dialog) instead for a short task that must be finished or canceled before the page is used again.

### Do

- Give the card a `title`, and put the actions that work on its content in `actions`.
- Use `flush` for a table that runs edge to edge.
- Put the main action of the card last in `footer`, as in a dialog.
- Use `variant="outline"` for a card inside a card or a panel, so the inner card does not cast a second shadow.
- Use `divided` when the body has parts of different kinds, such as facts, a list and totals, and lay out each part with a [Stack](grid.md#stack).
- Use `loading` with a `skeleton` shaped like the content on the first load, and `fetching` for a refresh.
- Pass `error` with `onRetry`, so a failed load can be tried again in place.

### Don't

- Don't add a border line around a raised card; the shadow is its edge. Use `variant="outline"` for the flat form.
- Don't put the card's actions both in `actions` and in `footer`; header actions work on the content, the footer finishes the card's task.
- Don't draw section rules by hand with borders or `hr`; use `divided`, so the rules run edge to edge in the `line` color.
- Don't wrap a card that holds buttons in a link. A clickable card has one link, and its buttons stay separate.
- Don't dim the data or bring back the skeleton on a refresh; `fetching` keeps the data on screen.
- Don't use `overflow-hidden` on a hand-built panel that holds sticky headings; use `overflow-clip`.

## Page header

`PageHeader`: the title is 24px semibold (`h1`). `count` adds a small accent pill beside the title. The line above the title (`eyebrow`) holds a section name, or on a page reached from another one a **back button and the trail** (`Breadcrumbs`): a back arrow (class `back-btn`) that leads to the nearest parent ("Back to Orders") with the path beside it. Detail pages (a person, an order, an invoice) and pages without a menu entry of their own have it. A sentence under the title (`description`) holds one line of context. `actions` sit on the right and stay together. `filters` (the scope of the page, such as `MonthTabs`) get a row of their own under the title, with the actions at its right; see [page-layout.md](page-layout.md).

```tsx
<PageHeader
  eyebrow={<Breadcrumbs items={[{ label: 'Orders', to: '/orders' }, { label: 'Order 1042' }]} />}
  title="Order 1042"
  description="Placed by Northwind Ltd on 4 Nov 2026."
  actions={<Button icon={Download}>Export</Button>}
/>
```

### When to use

- Use a page header once at the top of every page, for its title and the actions and scope of the whole page.
- Use a [section heading](#section-heading) instead to title a part of the page.
- Use a card `title` instead to name the content of one card.

### Do

- Keep the title short: the name of the page or of the record it shows.
- Use `eyebrow` for a section name, or for `Breadcrumbs` on a detail page.
- Keep `description` to one line of context.
- Put the scope of the page (a month, a date range) in `filters`, so it gets a row of its own.

### Don't

- Don't use more than one `PageHeader` on a page; its title is the page's only `h1`.
- Don't put more than one primary button in `actions`.
- Don't put actions that work on a single card in the page header; they go in that card's `actions`.

## Breadcrumbs

`Breadcrumbs`: the way back and the path to the current page, used as the `eyebrow` of a `PageHeader`. A round back button (class `back-btn`) leads to the nearest parent ("Back to Orders"); the trail beside it shows the whole path, with the parents as links.

```tsx
<Breadcrumbs items={[{ label: 'Teams', to: '/teams' }, { label: 'Sales', to: '/teams/sales' }, { label: 'Dana Ruiz' }]} />
```

A `Crumb` is `{ label, to }`, or `{ label, onSelect }` for a page that is a state of the current one (a person opened in a list). The last crumb is the current page and is not a link.

### When to use

- Use breadcrumbs on a detail page (a person, an order, an invoice) and on any page without a menu entry of its own.
- Use a plain section name in the `eyebrow` instead on a page that the side menu leads to.

### Do

- Start the trail at the page the person came from in the menu ("Orders"), and end it with the current page.
- Leave `to` and `onSelect` off the last crumb, so it reads as the current page.
- Use `onSelect` for a parent that is a state of the current page, such as a list with a person opened.

### Don't

- Don't add a separate back button next to the breadcrumbs; the back button is part of them.
- Don't use breadcrumbs as the main navigation between sections.
- Don't place breadcrumbs outside the `PageHeader` eyebrow; every page shows its way back in the same place.

## Section heading

`SectionHeading`: 16px semibold, a 12px `subtle` note under it, and an arrow link on the right (`to` and `link`, drawn as `ArrowLink`, see [buttons.md](buttons.md)). `id` goes on the heading, for links to it and a list of the page's sections.

## Folding groups and rows

A group heading or a row in a list or table that opens and closes has its chevron at the left edge, before the icon, dot or name.

| State | Chevron |
|---|---|
| Closed | `ChevronRight`, pointing right |
| Open | Turned 90 degrees, pointing down |

The whole heading is the button. The content folds with `Collapse` (`open`): height and fade, 200ms; the folded content stays mounted and is `inert`.

In a long list, the column headings stick to the top of the window (under `--header-h`), and each group heading sticks under them while its rows scroll past. The card around such a list clips with `overflow-clip`, not `overflow-hidden`, which would stop the headings from sticking. `Card` already does this.

A chevron at the right end of a control means it opens a menu or picker, and turns 180 degrees (see [buttons.md](buttons.md)).

### When to use

- Use `Collapse` with a chevron heading for groups in a long list or table that the person opens one at a time.
- Use a [disclosure](details.md) instead for one block of extra content behind a toggle, such as advanced settings.
- Use [tabs](controls.md) instead when the parts are alternatives and only one is shown at a time.

### Do

- Put the chevron at the left edge, before the icon, dot or name.
- Make the whole heading the button, with `aria-expanded`.
- Let the column headings and group headings stick in a long list, inside a container that clips with `overflow-clip`.

### Don't

- Don't put a folding chevron at the right end; there it means a menu or picker.
- Don't unmount folded content; `Collapse` keeps it mounted and `inert`.
- Don't make only the chevron clickable.

## Dialog

`Modal`: `open`, `title`, `onClose`, `children`, `footer` (buttons, right-aligned on a `panel` band) and `width` (default 520px). It is drawn on the page body over a dimmed, slightly blurred backdrop, with 8px corners and `shadow-dialog`. Escape and a click on the backdrop close it unless `dismissable` is false. An Escape that a list or picker inside used to close itself does not also close the dialog.

### When to use

- Use a dialog for a short task that blocks the page until it is done or canceled: a small form, a choice before an export.
- Use a [confirm dialog](#confirm-dialog) instead for a yes-or-no question before an action.
- Use a [side panel](#side-panel) instead to show the details of an item while the list stays usable.
- Use a page instead for a long form or content the person needs to link to.

### Do

- Give it a `title` that names the task, and put the buttons in `footer`, with the main action last.
- Keep the default `width` (520px) unless the content needs more.
- Set `dismissable` to false only when the person must answer before going on, such as accepting new terms.

### Don't

- Don't open a dialog from another dialog.
- Don't put a long scrolling page of content in a dialog.
- Don't use a dialog for a message that needs no answer; use a toast or a notice.

## Confirm dialog

A yes-or-no question before an action: `confirmDialog(options)` returns a promise of true or false, and `confirmThen(options, action)` runs `action` only when the person confirms. Both need `ConfirmHost` mounted once at the root of the app.

```tsx
<Button variant="danger" onClick={() => confirmThen({ title: 'Delete order 1042?', message: 'The order and its invoices are removed.', confirmLabel: 'Delete' }, remove)}>Delete</Button>
```

Options are `title`, `message`, `confirmLabel` and `tone` (`danger`, the default, adds a warning icon and a red confirm button; `default` uses the primary). For a destructive action the focus starts on Cancel, so a held Enter cannot delete. Escape and a click outside cancel; focus returns to the element that opened it. One confirmation is open at a time: a newer one cancels the one still open.

### When to use

- Use a confirm dialog before an action the person just started that cannot be undone: a delete, stopping a sync.
- Use Undo instead when the action can be reversed.
- Use an [inline confirmation](choices.md) instead for an action proposed in the page, or when several can wait side by side.

### Do

- Ask the question in the `title` ("Delete order 1042?") and say what happens in `message`.
- Name the action in `confirmLabel` ("Delete", "Archive"), not "OK" or "Yes".
- Use `tone="default"` for an action that does not remove or stop anything.
- Mount `ConfirmHost` once, at the root of the app.

### Don't

- Don't call `confirmDialog` without `ConfirmHost` mounted; the promise resolves to false and nothing is asked.
- Don't confirm actions that can be undone.
- Don't build a confirmation from `Modal` by hand; the confirm dialog sets the focus, the keys and the `alertdialog` role.

## Side panel

`SidePanel`: the details pane of a list. `mode="inline"` sits beside the list and leaves it usable; it sticks under `--sticky-top` while the page scrolls. `mode="sheet"` covers the page from the right (at most 420px wide) on a narrow screen: it takes the focus, keeps Tab inside and stops the page under it from scrolling.

| Prop | Use |
|---|---|
| `label` | The panel's accessible name |
| `header` | Who or what the panel is about, beside the arrows |
| `unit`, `onPrev`, `onNext` | The up and down arrows move to the previous and next item; `unit` names them ("Previous order"). Without a handler the arrow is disabled |
| `onClose` | The close button, Escape and (for a sheet) the backdrop |
| `expandTo`, `expandLabel` | An expand icon beside the arrows that opens the full page of the item (default label "Open the full page") |
| `actions` | Buttons that act on the item: beside the header when the panel is at least 46rem wide, under it otherwise |
| `footer` | A fixed footer on a `panel` band |
| `flush` | Inline only: no border, shadow or rounding, and no height of its own |

Escape closes it, but not while another dialog is open over it, and inline not while the person types in a field. The line under the header shows only once the content has scrolled under it. Every way of closing plays the exit first (180ms slide or fade), then calls `onClose`. See [page-layout.md](page-layout.md) for the list-with-details pattern.

### When to use

- Use a side panel for the details of an item chosen in a list, so the person can move between items without leaving the list.
- Use `mode="inline"` on a wide screen and `mode="sheet"` on a narrow one.
- Use a full page instead when the item needs more room than the panel; link to it with `expandTo`.
- Use a [dialog](#dialog) instead for a task that must be finished before the page is used again.

### Do

- Name the panel with `label` and the items with `unit` ("Previous order", "Next order").
- Pass `onPrev` and `onNext` so the arrows step through the list.
- Put actions on the item in `actions`, and lasting buttons such as Save in `footer`.
- Show the facts of the item with a `FieldList`.

### Don't

- Don't use `mode="sheet"` on a wide screen; it covers the list the person is working through.
- Don't use `flush` on a sheet; it applies to inline panels only.
- Don't open a side panel from another side panel.

## Motion

All of this stops for people who ask their computer to reduce motion.

| What | Motion |
|---|---|
| Card appears | Fades in, 200ms, when a page first shows it (`.card-enter`) |
| Page header, section heading | Fade only, 150ms |
| Clickable card, hover | Rises 1px and the shadow deepens, 150ms |
| Clickable card, pressed | Shrinks to 99% |
| Refresh line | Sweeps left to right, 1.2s loop. Static half-strength line under reduced motion |
| Skeleton shimmer | 1.8s, three sweeps, then still. Static gray under reduced motion |
| Fold (`Collapse`) | Height and fade, 200ms |
| Dialog | Backdrop fades in over 120ms; the card rises 8px and settles over 200ms; both leave in 120ms |
| Side panel | Sheet slides in from the right in 200ms; inline fades in; both leave in 180ms |

Never animated: numbers on refresh, table rows on refresh, sort or filter, and anything on every keystroke. The entrance plays when a card mounts, not when its data refreshes.

## Accessibility

- A clickable card has one link. A card that holds buttons is not wrapped in a link.
- Folding uses a real button with `aria-expanded`. Folded content is `inert`.
- Focus rings are the shared 2px accent outline.
- Without a border line, the card edge is the shadow. In forced-colors mode the browser draws its own edge.
- Headings keep their order: one `h1` per page (`PageHeader`), `h2` for card titles, section headings and dialog titles.
- A dialog is `role="dialog"` with `aria-modal`; the confirmation is `role="alertdialog"`; a sheet is a modal dialog and an inline panel a named region.

## Why this design

- A soft layered shadow instead of a border reads as depth without adding lines. Primer's overlays use shadow only; Radix's classic card layers a ring and an inner shadow; shadcn/ui's card is a hairline border plus a 1px shadow.
- Skeletons that match the final layout, shown only after a short wait, follow Nielsen Norman Group, Carbon and Primer. Primer advises no loading state under one second.
- Showing stale data with a thin progress line, not a dimmed card, follows TanStack Query's background-fetching pattern.
- A back button beside the trail gives a way back that does not depend on the browser.

## Sources

- shadcn/ui card: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/card.tsx
- Radix Themes card: https://www.radix-ui.com/themes/docs/components/card
- Primer page header: https://raw.githubusercontent.com/primer/react/main/packages/react/src/PageHeader/PageHeader.module.css
- Primer overlay: https://raw.githubusercontent.com/primer/react/main/packages/react/src/Overlay/Overlay.module.css
- Carbon tile: https://raw.githubusercontent.com/carbon-design-system/carbon/main/packages/styles/scss/components/tile/_tile.scss
- Skeleton screens (Nielsen Norman Group): https://www.nngroup.com/articles/skeleton-screens/
- Animation duration (Nielsen Norman Group): https://www.nngroup.com/articles/animation-duration/
- Carbon loading pattern: https://carbondesignsystem.com/patterns/loading-pattern/
- Primer loading pattern: https://primer.style/product/ui-patterns/loading/
- Cumulative layout shift: https://web.dev/articles/cls
- Reduced motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- Pause, stop, hide (WCAG 2.2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- TanStack Query background fetching: https://tanstack.com/query/latest/docs/framework/react/guides/background-fetching-indicators
