# App shell

The frame around every page: the side menu or the header bar, the background, the command palette, the account menu and the keyboard shortcuts list. Defined in `src/components/AppShell.tsx`, with `TopNav.tsx`, `ShellParts.tsx` (`Brand`, `BrandMark`, `SearchButton`, `RailTip`, `AccountMenu`), `CommandPalette.tsx`, `ShortcutsDialog.tsx` and `nav.ts`.

## Usage

```tsx
import { AppShell, type NavSection } from '@sarvika/drawingbook'
import { ChartBar, FileText, LayoutDashboard, Package, Settings, User, Users } from 'lucide-react'

const sections: NavSection[] = [
  {
    heading: 'Work',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/orders', label: 'Orders', icon: Package, badge: { count: 3, label: '3 orders waiting for review' } },
      { to: '/invoices', label: 'Invoices', icon: FileText },
    ],
  },
  {
    heading: 'Admin',
    items: [
      { to: '/people', label: 'People', icon: Users },
      {
        to: '/reports', label: 'Reports', icon: ChartBar,
        children: [
          { to: '/reports/sales', label: 'Sales', icon: ChartBar },
          { to: '/reports/stock', label: 'Stock', icon: ChartBar },
        ],
      },
      { to: '/settings', label: 'Settings', icon: Settings, account: true },
    ],
  },
]

<AppShell
  brand={{ name: 'Acme', detail: 'Northwind Ltd' }}
  sections={sections}
  path={location.pathname + location.search}
  user={{ name: 'Ada Lovelace', email: 'ada@example.com', detail: 'Administrator' }}
  accountItems={[{ label: 'Profile', icon: User, to: '/profile' }]}
  signOut={() => session.end()}
  goTo={{ o: { label: 'Orders', to: '/orders' }, i: { label: 'Invoices', to: '/invoices' } }}
>
  {page}
</AppShell>
```

| Prop | What it does |
|---|---|
| `brand` | `name`, `detail` (a second line, such as the organization) and `logo` (a mark; by default the first letter of the name on the primary color, `BrandMark`). The brand links to `/` |
| `sections` | The menu: `{ heading, items }`, each item a `NavItem` |
| `path` | The current path with its query. It marks the current page, closes the phone menu and unfolds the section that holds the page |
| `user`, `accountItems`, `signOut` | The account menu: `{ name, email, detail, photo }`, extra rows (`{ label, icon, to }` or `{ label, icon, onSelect }`), and Sign out as an address or an action. Without `signOut` the row is left out; without `user` there is no account menu |
| `commands` | More groups for the command palette, after the pages |
| `searchPlaceholder` | The palette's placeholder ("Search pages…") |
| `onSearchOpenChange` | Called when the palette opens or closes, such as to load its groups on first open |
| `onSearchChange` | Called on every change of the text typed in the palette |
| `searchLoading` | The palette is loading results: it shows Searching in place of No results |
| `goTo` | Pages that G and a letter opens, by letter |
| `topNavMaxItems` | With this many pages or fewer the pages sit in the header bar (`TopNav`) instead of the side menu. Default 4; 0 always uses the side menu |
| `storageKey` | Where the folded state of the menu and its sections is kept in `localStorage` (default `drawingbook.shell`) |
| `actions` | More controls at the right end of the header bar, before the account, such as a `ThemeSwitch`. Header layouts only |

A `NavItem` has `to`, `label`, usually `icon` (a lucide icon) and optionally:

| Field | Use |
|---|---|
| `badge` | `{ count, label }`: a count next to the label; `label` says what it counts, for screen readers and the tooltip |
| `children` | Makes the item a collapsible group of pages. A page inside a group can leave out `icon`; the folded menu then shows a dot |
| `keywords` | More words the command palette matches, such as a description of the page |
| `hidden` | Left out of the menu but still listed in the command palette |
| `account` | In the header bar, listed in the account menu instead of the bar (pages used rarely) |
| `end` | Current only on the exact path, not on sub-paths |
| `match` | A rule of its own for when the item is current; it gets the path with its query |
| `shortLabel` | The label in the header bar on phones, where the full label does not fit |

### When to use

- Use `AppShell` once, at the root of a signed-in app, around every page.
- Use `TopNav` on its own only for a frame that `AppShell`'s layouts do not cover; it is the bar `AppShell` draws for the header layouts.
- Use a plain page without the shell for sign-in, error and print pages, which have no menu.

### Do

- Pass `path` with its query (`location.pathname + location.search`), so the current page is marked and its section unfolds.
- Leave out of `sections` the pages a person may not open; there is no disabled item.
- Give every `badge` a `label` that says what it counts ("3 orders waiting for review").
- Give each app its own `storageKey` when several apps share one origin.
- Pass in `goTo` only pages the person can open.

### Don't

- Don't nest an `AppShell` inside a page; the shell sets the background on `<html>` and the sticky offsets for the whole window.
- Don't put rarely used pages in the bar of a header layout; mark them `account` so they move to the account menu.
- Don't add a menu item that runs an action; menu items are pages. Put actions in `commands` or in the page header.
- Don't use `hidden` to hide a page from a person who may not open it; hidden pages are still listed in the command palette.

## Layout

The menu is a white rounded card floating on a tinted background. The page content sits beside it as cards on the same background. An app with four pages or fewer gets a floating header bar instead of the side menu.

`AppShell`'s `layout` chooses the frame. `auto`, the default, makes the choice above by page count: the pages of all sections, groups replaced by their pages and hidden items left out, against `topNavMaxItems`.

| Layout | Pages | Brand, search and account | Use it for |
|---|---|---|---|
| `side` | A side menu floating on the canvas | In the side menu | An app with many pages and sections |
| `side-docked` | A side menu on the left edge, full height, with a line beside the page | In the side menu | The same, in an app whose pages fill the window edge to edge |
| `header` | A rounded bar floating at the top | In the bar | An app with a few pages |
| `header-full` | A bar across the whole width, on the top edge | In the bar | A few pages, in an app whose pages fill the window edge to edge |
| `header-side` | A side menu under a full-width bar | In the bar, with a search field in the middle | Many pages, with search as the main way to move around |
| `header-search` | A row under a full-width bar | In the bar, with a wide search field in the middle | Up to about eight pages, with search as the main way to move around |
| `frameless` | In the command palette only | The brand at the top left, `actions` and the account at the top right | One page of the app shown without the frame, such as onboarding (see Frameless page) |

| Part | Desktop (from 768px) | Phone |
|---|---|---|
| Side menu (`side`) | A card, 240px wide (64px collapsed), 10px from the window edge | A drawer card, 292px wide, over a dimmed page |
| Side menu (`side-docked`, `header-side`) | 240px wide (64px collapsed), on the edge, with a line beside the page. Under a header it starts below the bar, and its foot holds the button that folds it | A drawer, 308px wide, over a dimmed page |
| Phone bar (`side`, `side-docked`) | None beside the menu | A floating bar, 48px tall, with the menu button, the brand and search |
| Header bar (`TopNav`) | Floating: 52px tall with a margin. Full width: 56px on the top edge. The row of pages under it: 44px | The same bar, with `shortLabel`s and no icons; pages that do not fit scroll sideways. Under `header-side`, a menu button opens the side menu as a drawer |
| Background | `canvas`, with the `background` option over it (see Background) | The same |

### When to use

- Use `auto` (the default) unless the app has a reason to fix the frame; it picks the header bar for four pages or fewer and the side menu otherwise.
- Use `side-docked` or `header-full` when the pages fill the window edge to edge, such as a board or an editor.
- Use `header-side` or `header-search` when search is the main way to move around the app.

### Do

- Count pages the way `auto` does (groups replaced by their pages, hidden items left out) before choosing a header layout.
- Use `topNavMaxItems` to move the point where `auto` switches, rather than fixing `layout` for one page count.
- Offset sticky parts of a page with `--header-h` and `--sticky-top`, so they sit under the bar in every layout.
- Set `shortLabel` on items whose label does not fit the header bar on a phone.

### Don't

- Don't use `header` for more pages than fit beside the brand; use `header-search`, which puts them on a row of their own.
- Don't hard-code the height of the bar in a page; it differs between layouts.
- Don't switch layouts from page to page in one app; the frame stays the same while a person moves around. `frameless` is the exception, for a page that takes the whole window for one task.

## Background

`AppShell`'s `background` chooses what is drawn on the canvas behind the frame: one of the built-in options, or an image or gradient of the app's own. Each built-in option is fixed to the window, so it stays while the page scrolls, and is faint enough that gray text on it keeps its contrast in both themes.

| `background` | What it draws | Use it for |
|---|---|---|
| `glow` | Two soft radial washes at the top: purple in the middle, blue at the left. The default | Most apps |
| `plain` | The canvas color only | Dense pages, or an app with a strong brand color of its own |
| `wash` | One even band across the top, from purple to blue, gone by 520px | A calmer version of the glow, with no bright spot |
| `dots` | A 20px dot grid in `line-strong`, fading into the canvas down the page | Editors, boards and other canvas-like pages |
| `grid` | A 32px line grid in `line-strong` at 50%, fading into the canvas down the page | The same, where a ruled look fits better |
| `{ image, … }` | The app's own image or gradient (see Custom background) | An app with a brand image or pattern of its own |

The glow colors are `--glow-a` and `--glow-b` (see Themes). The option is set as `data-background` on `<html>` (no attribute for `glow`) and removed when the shell unmounts. A page that sets the attribute in its HTML has the background from the first paint:

```html
<html lang="en" data-background="dots">
```

### Custom background

Pass an object instead of a name to draw an image or gradient of the app's own. It is drawn on the canvas, fixed to the window, behind the frame:

```tsx
<AppShell
  background={{
    image: 'url(/images/backdrop.jpg)',
    darkImage: 'url(/images/backdrop-dark.jpg)',
    position: 'top',
  }}
  {...props}
>
  {page}
</AppShell>
```

| Field | Default | What it sets |
|---|---|---|
| `image` | | The CSS `background-image`: `url(…)`, a gradient, or several layers separated by commas |
| `darkImage` | `image` | The `background-image` in the dark theme |
| `size` | `cover` | The CSS `background-size` |
| `position` | `center` | The CSS `background-position` |
| `repeat` | `no-repeat` | The CSS `background-repeat` |

The shell sets `data-background="custom"` on `<html>` and the values as `--shell-bg-image`, `--shell-bg-image-dark`, `--shell-bg-size`, `--shell-bg-position` and `--shell-bg-repeat`, and removes them when it unmounts. A page can set the same in its HTML to have the background from the first paint:

```html
<html lang="en" data-background="custom" style="--shell-bg-image: url(/images/backdrop.jpg)">
```

The menus, bars and cards stay opaque, so the image shows only in the space around them. Gray text that sits on the background, such as a page title or a scope row, still has to read on it. To soften a busy image, put a layer of the canvas color over it:

```tsx
background={{ image: 'linear-gradient(rgb(241 241 242 / 0.7), rgb(241 241 242 / 0.7)), url(/images/backdrop.jpg)' }}
```

### When to use

- Use `glow`, the default, for most apps.
- Use `plain` for dense pages or for an app whose brand color would clash with the glow.
- Use `dots` or `grid` for editors, boards and other canvas-like pages.

### Do

- Set `data-background` in the page's HTML as well when the option is not `glow`, so the first paint has it.
- Change the glow through `--glow-a` and `--glow-b` when only its colors need to change.
- Check gray text on the background in both themes after changing the glow colors or setting a custom background.
- Give a custom background a `darkImage` when the image is light, so the dark theme does not show a bright window.

### Don't

- Don't use a high-contrast image or a strong gradient as a custom background; keep it faint, or soften it, so the cards and their text win.
- Don't set a different background on each page; the option belongs to the shell and applies to the whole app.
- Don't use `dots` or `grid` on list and table pages, where the pattern competes with the rows.

## Page width

`AppShell`'s `width` sets how wide the page is inside the frame. The frame's padding (16px a side, 32px from the `md` breakpoint) is outside this width. Inside it, text, tables, code blocks and cards take the full width, so they line up at both edges.

| `width` | Page width | Use it for |
|---|---|---|
| `fluid` | Fills the space beside the menu or under the header bar. The default | Lists, tables and dashboards that use every column they get |
| `fixed` | At most 1280px, centered | Pages that mix text, tables and code, such as documentation and record details |
| `narrow` | At most 960px, centered | Reading, settings and forms |

The values are in `SHELL_WIDTHS`. A page that needs one block at another width, such as a wide table on a `narrow` page, scrolls that block sideways rather than widening the page.

### When to use

- Use `fluid`, the default, for apps whose pages are mostly lists, tables and dashboards.
- Use `fixed` for documentation and other pages where text sits between tables and code.
- Use `narrow` for an app of settings, forms or long text.

### Do

- Let text, tables and code blocks take the page's full width, so their edges line up.
- Choose one width for the whole app; the option belongs to the shell.
- Check the longest table at the chosen width; it scrolls sideways when it does not fit.

### Don't

- Don't cap text, tables or code blocks at widths of their own inside the page; choose a narrower `width` instead.
- Don't wrap the page in a container with its own `max-width`.
- Don't use `narrow` for pages with wide tables.

## Frameless page

A page without the frame: no side menu, header bar or phone bar. The page sits on the same background as the app, with the brand at the top left, a few controls at the top right and an optional row of links at the foot of the window. It is for pages a person sees before signing in or outside the app's pages: sign-in, sign-up, password reset, an invitation, a "page not found" for a signed-out person.

`FramelessShell` draws it on its own. It needs no pages, no path and no person, so it fits routes that render before the app knows who is signed in. `AppShell`'s `layout="frameless"` draws the same page inside the app: the pages stay in the command palette (⌘K), the account menu is at the top right, and the keyboard shortcuts still work.

```tsx
<FramelessShell brand={brand} actions={<ThemeSwitch />} footer={<><TextAnchor href="/terms">Terms</TextAnchor><TextAnchor href="/privacy">Privacy</TextAnchor></>}>
  <Heading level={1}>Sign in to Acme</Heading>
  <Card>
    <form className="flex flex-col gap-4">
      <Field label="Email"><Input type="email" autoComplete="email" /></Field>
      <Field label="Password"><Input type="password" autoComplete="current-password" /></Field>
      <Button variant="primary" type="submit">Sign in</Button>
    </form>
  </Card>
</FramelessShell>
```

| Prop | Default | What it sets |
|---|---|---|
| `brand` | None | The brand at the top left. Leave it out when the page shows its own logo above the form |
| `background` | `glow` | The page background, as on `AppShell` (see Background) |
| `width` | `form` | `form` (at most 400px), `narrow` (960px), `fixed` (1280px) or `fluid`. The values are in `FRAMELESS_WIDTHS` |
| `align` | `center` | `center` puts the page in the middle of the window; `top` starts it under the brand, for pages that scroll |
| `actions` | None | Controls at the top right, such as a theme switch or a link to sign up |
| `footer` | None | A centered row at the foot of the window, in small gray text |

The padding is 16px a side and 32px from the `md` breakpoint, as in the frame. A page taller than the window scrolls from the top, so centering never cuts off its first lines. `layout="frameless"` uses `AppShell`'s `width` and starts the page at the top.

The page is a column of blocks 24px apart, as in the frame, so `Grid`, `Column`, `Stack`, `Card` and `Surface` lay it out the same way. A `Grid` follows the width of its own area, not the window's, so the `width` option decides its columns:

| `width` | `Grid` size | Columns | Example |
|---|---|---|---|
| `form` | `sm` | 4 | Two name fields side by side: `span={{ sm: 2 }}` each |
| `narrow` | `lg` | 12 | The form beside a panel about the product: two `Column`s of `span={6}`, stacked below the grid's `md` size |
| `fixed`, `fluid` | `lg` | 12 | Wider layouts, as in the frame |

Write the columns in the order they read on a phone: the form first, the panel after it.

`brand`, `actions` and `footer` are all optional. Without them nothing is drawn above or below the page, and the page is all there is: put the brand's mark above the heading (`BrandMark`) and the links under the card. An error page can be `ErrorState` with `page` on its own.

### When to use

- Use `FramelessShell` for sign-in, sign-up, password reset, invitations and other pages outside the app.
- Use `layout="frameless"` for one page of the app that takes the whole window for one task, such as the first setup after sign-up.
- Use `width="narrow"` with `align="top"` for longer pages, such as the steps of onboarding or the terms.

### Do

- Keep the page to one task: one card with the form, a heading over it and the links that lead elsewhere under it.
- Use the same `background` as the app, so signing in does not change the look of the window.
- Put the links to the terms and the privacy policy in `footer`.
- Without `brand`, show the brand inside the page, so a person still sees whose sign-in it is.

### Don't

- Don't put the app's navigation on a frameless page; a person who needs it should be in the frame.
- Don't use `layout="frameless"` for a sign-in page; `AppShell` needs the pages and the person, which a signed-out page does not have.
- Don't put more than two controls in `actions`.

## Side menu

The side menu holds the brand, search, the pages in sections and the account. `AppShell` draws it for the `side`, `side-docked` and `header-side` layouts from `sections`. Its parts are listed in [Side menu anatomy](#side-menu-anatomy), its looks in [Item states](#item-states), the icon-only form in [Collapsed menu](#collapsed-menu) and the drawer in [Phone](#phone).

### When to use

- Use the side menu for an app with more than four pages or with sections of pages.
- Use a group (`children`) for a page with a few sub-pages of the same kind.
- Use the header bar instead for an app with four pages or fewer.

### Do

- Name sections in sentence case with one word where it fits ("Work", "Admin").
- Keep groups one level deep; a group's pages have no children of their own.
- Give each item a different icon, so the collapsed menu, which shows icons only, tells them apart.
- Use `badge` for a count the person should act on, and nothing else.

### Don't

- Don't show a disabled item; leave out the pages a person may not open.
- Don't use a count badge for totals that are only information.
- Don't give the menu a dark or colored fill; it stays the `sidebar` color so the content wins.
- Don't rely on the tooltip of the collapsed menu as the only name of an item; give every item a `label`.

## Side menu anatomy

1. **Brand row.** Logo, name, detail line, and a button that collapses the menu.
2. **Search field.** Opens the command palette (⌘K on a Mac, Ctrl+K elsewhere).
3. **Sections.** A heading in sentence case, 12px, medium weight, `subtle`. A heading folds its section, and the choice is remembered. Opening a page unfolds its section; it can be folded again while on the page.
4. **Items.** 34px tall, 10px radius, 16px icon, 14px text, 12px gap.
5. **Groups.** An item with `children`. Its pages sit under a thin guide line, 28px tall, 13px text. A group is open while one of its pages is current.
6. **Account.** Avatar, name and detail line at the bottom. It opens a menu above it.

The list scrolls when it is taller than the window and fades out at the bottom edge (`.fade-bottom`), so a cut-off row reads as "more below".

## Item states

| State | Look |
|---|---|
| Default | `ink-2` text, icon in `icon` gray (4.45:1 on white, 3.94:1 on the hover tint) |
| Hover | `hover` tint, text `ink`. No movement. Color fade |
| Selected | `accent-soft` fill, `accent-ink` text in medium weight, accent icon, a 3px accent bar inside the left edge. Three cues, none of them color alone |
| Keyboard focus | 2px accent outline with a 2px gap (the shared focus ring) |
| With a count | An amber pill (`warn-soft` fill, `warn` text) with tabular figures. A dot in the collapsed menu |
| Disabled | Not shown. An item a person may not use is left out of `sections` |

In the header bar the selected page has accent text and icon and a 2px accent line under it.

## Collapsed menu

64px wide, icons only, sections separated by thin lines. The expand button sits under the logo. Hovering or focusing an icon shows a tooltip with the name (`RailTip`, drawn on the page body so the scrolling list cannot clip it). Groups list their pages as icons. The choice is remembered. ⌘B (Ctrl+B elsewhere) toggles it, except while typing in a field.

## Header navigation

`TopNav` is the bar at the top of the window: the brand, the pages, search and the account. `AppShell` draws it for the `header`, `header-full`, `header-side` and `header-search` layouts; see [Layout](#layout) for the sizes. Its props give the forms of the bar: `variant` (`floating`, a rounded bar with a margin, or `full`, across the whole width on the top edge), `search` (`button`, a small button that widens from the lg breakpoint, or `field`, a wide field in the middle) and `pagesBelow` (the pages on a second row). Without `items` the bar holds the brand, search and account only, as in `header-side`. The selected page has accent text and icon and a 2px accent line under it. On a phone the bar shows each item's `shortLabel` without icons, and pages that do not fit scroll sideways.

```tsx
<TopNav
  brand={{ name: 'Acme' }}
  items={pages}
  path={location.pathname}
  user={user}
  onSearch={() => setPaletteOpen(true)}
  variant="full"
/>
```

### When to use

- Use the header bar for an app with four pages or fewer, so the content gets the full width.
- Use `pagesBelow` (the `header-search` layout) for up to about eight pages with search as the main way to move around.
- Use the side menu instead when the app has sections of pages or more pages than fit in the bar.

### Do

- Keep labels to one or two words and set a `shortLabel` for any that do not fit on a phone.
- Mark pages used rarely, such as Settings, with `account`, so they sit in the account menu instead of the bar.
- Pass `onSearch` so the bar shows search; without it the search button is left out.
- Use `variant="full"` when the pages fill the window edge to edge.

### Don't

- Don't pass a group (an item with `children`) to `TopNav`; it draws plain links only. `AppShell` passes the group's pages in its place.
- Don't add buttons that run actions to the bar; actions belong in the page header.
- Don't let the bar wrap onto two lines; move pages to `account` or switch to `pagesBelow` or the side menu.

## Account menu

`AccountMenu`: the avatar, name, email and detail line, then `accountItems` (and, in the header bar, items marked `account`), then the **Appearance** row with the light and dark switch ([dark-mode.md](dark-mode.md)), then Sign out. Escape closes it and returns focus to its button; a click outside or choosing a row closes it. In the side menu it opens above the footer (to the side when the menu is collapsed); in the header bar it opens below the bar. The menu is drawn on the page body, so the sidebar or a card that hides its overflow cannot clip it; Tab moves from the button into the menu, and past its last row closes it.

### When to use

- Use the account menu for what belongs to the signed-in person: their profile, their preferences, the theme and Sign out.
- Use it in the header bar for pages used rarely (`account` on the item).
- Use the side menu or the header bar instead for pages people work in every day.

### Do

- Pass `user` with a `detail` line that says the person's role or organization.
- Keep `accountItems` short: two or three rows such as Profile and Preferences.
- Give each row an `icon`, matching the other rows.
- Pass `signOut` as an address or an action, so the menu ends with Sign out.

### Don't

- Don't put work pages or actions on records in the account menu.
- Don't add a theme switch of your own; the Appearance row is already there.
- Don't leave out `user` in an app with sign-in; without it there is no account menu.

## Command palette

`CommandPalette` takes `groups` of `{ heading, items, searchOnly }`. AppShell puts a **Pages** group first (every page of `sections`, hidden ones included), then `commands`. An item has `id`, `label`, and `to` or `onSelect`; optionally `icon`, `render` (an avatar with a name, for example; `label` is still what is searched), `keywords` and `hint` (a note at the right). A group with `searchOnly` (people, records) is listed only once something is typed, so long lists do not bury the pages. ⌘K (Ctrl+K) opens and closes it, Enter opens the chosen row, Escape or a click outside closes it.

### Loading results

The palette filters its groups by the typed text itself. For records that are too many to send to the browser, the app loads them instead:

- `onOpenChange` (`onSearchOpenChange` on `AppShell`) tells the app the palette opened, so it can load groups it does not have yet.
- `onSearchChange` reports every change of the typed text, and an empty text when the palette closes itself. The text is cleared on every close.
- `loading` shows a Searching row, and hides No results until the load ends.
- A group with `filter: false` holds items that already match the text, such as a server's results. The palette shows them as given, after the groups it filtered.

`useCommandSearch(load, { delay, minLength })` does the loading part. It calls `load(text, signal)` after a pause in typing (200 ms), aborts the signal when the text changes, and drops answers for older text, so results never belong to text that is no longer typed. It returns `onSearchChange`, `loading` and `groups` (marked `filter: false`) to pass to the palette, and `error` from the last load.

```tsx
const search = useCommandSearch(async (text, signal) => {
  const res = await fetch(`/api/search?q=${encodeURIComponent(text)}`, { signal })
  const orders: Order[] = await res.json()
  return [{ heading: 'Orders', items: orders.map((o) => ({ id: o.id, label: o.number, hint: o.customer, to: `/orders/${o.id}` })) }]
})

<AppShell commands={[...actions, ...search.groups]} onSearchChange={search.onSearchChange} searchLoading={search.loading}>
```

### When to use

- Use the command palette to reach any page or record by name from anywhere in the app.
- Use `commands` for actions a person runs often and wants to reach without finding the page, such as New order.
- Use the page's own search instead to narrow a list on that page.

### Do

- Add `keywords` with other words people use for an item ("billing" for Invoices).
- Mark long groups such as people or records `searchOnly`, so the pages stay at the top.
- Use `render` for an item that is easier to recognize with an avatar, and keep `label` as the text that is searched.
- Use `hint` for a short note at the right, such as the key that does the same.
- Load records from the server with `useCommandSearch` once they are more than a few hundred.

### Don't

- Don't list actions a person may not run; leave them out of `commands`.
- Don't draw a second `CommandPalette` beside the one `AppShell` draws; add groups through `commands`.
- Don't filter loaded results in the browser again; mark them `filter: false` so the server's matches all show.
- Don't repeat the pages in `commands`; `AppShell` already lists every page, hidden ones included, in the Pages group.

## Phone

The menu button opens the drawer. A tap on the dimmed page, or a change of page, closes it. Rows are 44px tall. The floating bar stays at the top while the page scrolls, on a canvas strip so content does not show between the bar and the edge.

## Tokens

| Token | Light value | Use |
|---|---|---|
| `canvas` | `#F1F1F2` | The background behind everything |
| `sidebar` | `#FFFFFF` | The menu card |
| `hover` | `#F1F1F2` | Hover tint of a menu row, the search field |
| `icon` | `#77777E` | Menu and account-menu icons |
| `shadow-float` | `0 0 0 1px rgba(22,22,29,.08), 0 6px 18px -8px rgba(22,22,29,.12)` | The menu card and the header bar |
| `radius-float` | 16px | The menu card and the header bar |
| `radius-item` | 10px | Menu rows, the account menu |

Sticky parts of pages offset themselves with `--header-h` (the height of the header above the page) and `--sticky-top`. The shell sets them: 0 beside the menu on desktop, 3.75rem under the phone bar, 4rem under the floating header bar (`--sticky-top` 5rem there), 3.5rem under the full-width bar (4.5rem), 6.25rem under the bar with a row of pages (7.25rem), and 0 on a frameless page (1rem).

## Accessibility

- The current page is marked `aria-current="page"` and shown with three cues.
- Folded sections are `inert` (`Collapse`): their links cannot be reached by keyboard or read out.
- Icon-only items have an accessible name (with the badge label when there is a count), and a tooltip on hover and on keyboard focus.
- Menu items are 34px on desktop (above the 24px WCAG 2.2 minimum) and 44px on phones.
- Contrast: item text 13.9:1 on white; accent text on its tint 12.6:1; the accent icon on its tint 5.2:1; gray icons 4.45:1 on white and 3.94:1 on the hover tint (graphics need 3:1).
- The search button carries `aria-keyshortcuts`.
- Motion respects `prefers-reduced-motion`.

## Why this design

- A quiet menu on a tinted background with a bright working surface is the pattern the research found most often in well-made work apps. Linear dimmed its sidebar "a few notches" so the content wins and removed dividers ("structure should be felt, not seen").
- A floating card keeps the menu and the content visibly separate without a divider line. It costs about 20px of width.
- Folding sections and a guide line for sub-pages keep a 15-item admin menu readable. The same guide line is used by shadcn/ui.
- Collapsing to icons suits daily-use apps, but an icon alone fails without a name, so the collapsed menu always offers one.
- Loud elements (dark navy sidebars, bright gradients, heavy glass) were rejected: they look striking in a picture but read as a template and compete with the data.

## Sources

- Linear: https://linear.app/now/how-we-redesigned-the-linear-ui and https://linear.app/now/behind-the-latest-design-refresh
- shadcn/ui sidebar (measured): https://ui.shadcn.com/docs/components/sidebar
- Vercel Geist materials: https://vercel.com/geist/materials
- Radix Colors, the 12-step scale: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- Nielsen Norman Group on vertical navigation: https://www.nngroup.com/articles/vertical-nav/
- WCAG 2.2: target size (minimum) and non-text contrast: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html and https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
