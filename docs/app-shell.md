# App shell

The frame around every page: the side menu or the header bar, the background, the command palette, the account menu and the keyboard shortcuts list. Defined in `src/components/AppShell.tsx`, with `TopNav.tsx`, `ShellParts.tsx` (`Brand`, `BrandMark`, `SearchButton`, `RailTip`, `AccountMenu`), `CommandPalette.tsx`, `ShortcutsDialog.tsx` and `nav.ts`.

## Usage

```tsx
import { AppShell, type NavSection } from 'drawingbook-react'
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
| `goTo` | Pages that G and a letter opens, by letter |
| `topNavMaxItems` | With this many pages or fewer the pages sit in the header bar (`TopNav`) instead of the side menu. Default 4; 0 always uses the side menu |
| `storageKey` | Where the folded state of the menu and its sections is kept in `localStorage` (default `drawingbook.shell`) |

A `NavItem` has `to`, `label`, `icon` (a lucide icon) and optionally:

| Field | Use |
|---|---|
| `badge` | `{ count, label }`: a count next to the label; `label` says what it counts, for screen readers and the tooltip |
| `children` | Makes the item a collapsible group of pages |
| `hidden` | Left out of the menu but still listed in the command palette |
| `account` | In the header bar, listed in the account menu instead of the bar (pages used rarely) |
| `end` | Current only on the exact path, not on sub-paths |
| `match` | A rule of its own for when the item is current; it gets the path with its query |
| `shortLabel` | The label in the header bar on phones, where the full label does not fit |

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

```
side                            header
┌──────┐                        ╭──────────────────────────╮
│ menu │  page                  │ brand  pages    ⌕    ◯   │
│      │                        ╰──────────────────────────╯
│      │                          page
└──────┘

header-side                     header-search
┌──────────────────────────┐    ┌──────────────────────────┐
│ brand  [ ⌕ search  ]  ◯  │    │ brand  [ ⌕ search  ]  ◯  │
├──────┬───────────────────┤    │ pages  ─────             │
│ menu │  page             │    ├──────────────────────────┤
│      │                   │    │  page                    │
└──────┴───────────────────┘    └──────────────────────────┘
```

| Part | Desktop (from 768px) | Phone |
|---|---|---|
| Side menu (`side`) | A card, 240px wide (64px collapsed), 10px from the window edge | A drawer card, 292px wide, over a dimmed page |
| Side menu (`side-docked`, `header-side`) | 240px wide (64px collapsed), on the edge, with a line beside the page. Under a header it starts below the bar, and its foot holds the button that folds it | A drawer, 308px wide, over a dimmed page |
| Phone bar (`side`, `side-docked`) | None beside the menu | A floating bar, 48px tall, with the menu button, the brand and search |
| Header bar (`TopNav`) | Floating: 52px tall with a margin. Full width: 56px on the top edge. The row of pages under it: 44px | The same bar, with `shortLabel`s and no icons; pages that do not fit scroll sideways. Under `header-side`, a menu button opens the side menu as a drawer |
| Background | `canvas`, with the `background` option over it (see Background) | The same |

## Background

`AppShell`'s `background` chooses what is drawn on the canvas behind the frame. Each option is fixed to the window, so it stays while the page scrolls, and is faint enough that gray text on it keeps its contrast in both themes.

| `background` | What it draws | Use it for |
|---|---|---|
| `glow` | Two soft radial washes at the top: purple in the middle, blue at the left. The default | Most apps |
| `plain` | The canvas color only | Dense pages, or an app with a strong brand color of its own |
| `wash` | One even band across the top, from purple to blue, gone by 520px | A calmer version of the glow, with no bright spot |
| `dots` | A 20px dot grid in `line-strong`, fading into the canvas down the page | Editors, boards and other canvas-like pages |
| `grid` | A 32px line grid in `line-strong` at 50%, fading into the canvas down the page | The same, where a ruled look fits better |

The glow colors are `--glow-a` and `--glow-b` (see Themes). The option is set as `data-background` on `<html>` (no attribute for `glow`) and removed when the shell unmounts. A page that sets the attribute in its HTML has the background from the first paint:

```html
<html lang="en" data-background="dots">
```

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

## Account menu

`AccountMenu`: the avatar, name, email and detail line, then `accountItems` (and, in the header bar, items marked `account`), then the **Appearance** row with the light and dark switch ([dark-mode.md](dark-mode.md)), then Sign out. Escape closes it and returns focus to its button; a click outside or choosing a row closes it. In the side menu it opens above the footer (to the side when the menu is collapsed); in the header bar it opens below the bar. The menu is drawn on the page body, so the sidebar or a card that hides its overflow cannot clip it; Tab moves from the button into the menu, and past its last row closes it.

## Command palette

`CommandPalette` takes `groups` of `{ heading, items, searchOnly }`. AppShell puts a **Pages** group first (every page of `sections`, hidden ones included), then `commands`. An item has `id`, `label`, and `to` or `onSelect`; optionally `icon`, `render` (an avatar with a name, for example; `label` is still what is searched), `keywords` and `hint` (a note at the right). A group with `searchOnly` (people, records) is listed only once something is typed, so long lists do not bury the pages. ⌘K (Ctrl+K) opens and closes it, Enter opens the chosen row, Escape or a click outside closes it.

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

Sticky parts of pages offset themselves with `--header-h` (the height of the header above the page) and `--sticky-top`. The shell sets them: 0 beside the menu on desktop, 3.75rem under the phone bar, 4rem under the floating header bar (`--sticky-top` 5rem there), 3.5rem under the full-width bar (4.5rem), and 6.25rem under the bar with a row of pages (7.25rem).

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
