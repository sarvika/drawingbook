# Containers: card, page header, section heading

The frames that hold a page's content. Defined in `src/components/ui.tsx` (`Card`, `PageHeader`, `SectionHeading`, `Collapse`, `Modal`), `src/components/Breadcrumbs.tsx` and `src/components/SidePanel.tsx`, with the motion in `src/styles/base.css`.

## Card

A white, raised panel on the tinted page background. No border line: a faint edge, a close shadow and a long soft shadow (`shadow-card`) separate it from the page. Corners are 16px (`rounded-float`).

| Part | Rule |
|---|---|
| Header | Optional (`title`, `note`, `icon`, `actions`). Icon, title (14px semibold), note (12px `subtle`) and actions on the right. No divider line. Padding 20px sides, 16px top |
| Body | 20px padding (`bodyClassName` changes it). `flush` removes it, for tables that run edge to edge |
| Table inside a card | The table's own header row (a `panel` band) separates it from the card header; see [tables.md](tables.md) |
| Clickable card | One real link covers the card (class `lift`). Buttons inside stay separately clickable |

```tsx
<Card title="Invoices" note="November 2026" actions={<Button size="sm" variant="primary">New invoice</Button>} flush>
  <DataTable label="Invoices" columns={columns} rows={invoices} rowId={(r) => r.id} />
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

## Page header

`PageHeader`: the title is 24px semibold (`h1`). `count` adds a small accent pill beside the title. The line above the title (`eyebrow`) holds a section name, or on a page reached from another one a **back button and the trail** (`Breadcrumbs`): a back arrow (class `back-btn`) that leads to the nearest parent ("Back to Orders") with the path beside it. Detail pages (a person, an order, an invoice) and pages without a menu entry of their own have it. A sentence under the title (`description`) holds one line of context. `actions` sit on the right and stay together. `filters` (the scope of the page, such as `MonthTabs`) get a row of their own under the title, with the actions at its right; see [page-layout.md](page-layout.md).

```tsx
<PageHeader
  eyebrow={<Breadcrumbs items={[{ label: 'Orders', to: '/orders' }, { label: 'Order 1042' }]} />}
  title="Order 1042"
  description="Placed by Northwind Ltd on 4 Nov 2026."
  actions={<Button><Download className="size-4" />Export</Button>}
/>
```

A `Crumb` is `{ label, to }`, or `{ label, onSelect }` for a page that is a state of the current one (a person opened in a list). The last crumb is the current page and is not a link.

## Section heading

`SectionHeading`: 16px semibold, a 12px `subtle` note under it, and an arrow link on the right (`to` and `link`, drawn as `ArrowLink`, see [buttons.md](buttons.md)).

## Folding groups and rows

A group heading or a row in a list or table that opens and closes has its chevron at the left edge, before the icon, dot or name.

| State | Chevron |
|---|---|
| Closed | `ChevronRight`, pointing right |
| Open | Turned 90 degrees, pointing down |

The whole heading is the button. The content folds with `Collapse` (`open`): height and fade, 200ms; the folded content stays mounted and is `inert`.

In a long list, the column headings stick to the top of the window (under `--header-h`), and each group heading sticks under them while its rows scroll past. The card around such a list clips with `overflow-clip`, not `overflow-hidden`, which would stop the headings from sticking. `Card` already does this.

A chevron at the right end of a control means it opens a menu or picker, and turns 180 degrees (see [buttons.md](buttons.md)).

## Dialog

`Modal`: `open`, `title`, `onClose`, `children`, `footer` (buttons, right-aligned on a `panel` band) and `width` (default 520px). It is drawn on the page body over a dimmed, slightly blurred backdrop, with 8px corners and `shadow-dialog`. Escape and a click on the backdrop close it unless `dismissable` is false. An Escape that a list or picker inside used to close itself does not also close the dialog.

For a yes-or-no question use `confirmDialog(options)` (a promise of true or false) or `confirmThen(options, action)` with `ConfirmHost` mounted once. Options are `title`, `message`, `confirmLabel` and `tone` (`danger`, the default, adds a warning icon and a red confirm button; `default` uses the primary). For a destructive action the focus starts on Cancel, so a held Enter cannot delete. Escape and a click outside cancel; focus returns to the element that opened it.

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
