# Drawing Book

Drawing Book (`@sarvika/drawingbook`) is a React component library for work apps: an app shell, buttons, containers, figures, controls, tables, status messages and loading states, with design tokens for a light and a dark theme. Each topic below has a page with what a part is, how it is built, its states, how it behaves from the keyboard and the sources behind the choices.

## Install and set up

```sh
npm install @sarvika/drawingbook
```

React 19 is a peer dependency. The rich text editor (`@sarvika/drawingbook/rich-text`) also needs `@tiptap/react`, `@tiptap/pm` and `@tiptap/starter-kit`; apps that do not use it can leave them out. The AG-UI adapter (`@sarvika/drawingbook/ag-ui`) takes an agent from `@ag-ui/client` ([agents.md](agents.md)).

Styles come in two forms:

| Import | For |
|---|---|
| `@sarvika/drawingbook/styles.css` | An app without Tailwind. Prebuilt: Tailwind's reset, the utilities the components use, the tokens and the base styles |
| `@sarvika/drawingbook/tailwind.css` | An app that builds with Tailwind CSS v4. Import it after Tailwind (`@import "tailwindcss"; @import "@sarvika/drawingbook/tailwind.css";`). The tokens become Tailwind theme values (`bg-surface`, `text-muted`, `rounded-control`) for the app's own markup too |

The tokens name the fonts Geist and Geist Mono. The package does not include the font files; the app loads them.

Mount the shared hosts once, near the root, and start the theme:

```tsx
import '@sarvika/drawingbook/styles.css'
import { ConfirmHost, LiveAnnouncer, RoutingProvider, Toaster, initTheme } from '@sarvika/drawingbook'

initTheme()

root.render(
  <RoutingProvider link={RouterLink} navigate={navigate}>
    <App />
    <Toaster />
    <LiveAnnouncer />
    <ConfirmHost />
  </RoutingProvider>,
)
```

- `RoutingProvider` passes the app router's link component and navigate function to every link, the command palette and the go-to keys. Without it, links are plain anchors and navigation loads the page.
- `Toaster` shows toasts sent with `toast` ([status.md](status.md)), `LiveAnnouncer` is the polite live region behind `announce`, and `ConfirmHost` draws the dialog that `confirmDialog` and `confirmThen` open.
- `initTheme()` applies the saved theme and follows changes made in other tabs. A short script in the page sets the theme before the first paint; see [dark-mode.md](dark-mode.md).

## Components

| Topic | Parts | Page |
|---|---|---|
| Foundations | Color, type, corner and shadow tokens and how to use them; `Text`, `Heading`; `Icon`, `IconMark` | [foundations.md](foundations.md) |
| App shell | `AppShell`, `TopNav`, `CommandPalette`, `AccountMenu`, `Brand`, `ShortcutsDialog` | [app-shell.md](app-shell.md) |
| Buttons and links | `Button`, `IconButton`, `ButtonLink`, `ButtonAnchor`, `MenuButton`, `TextLink`, `TextAnchor`, `ArrowLink` | [buttons.md](buttons.md) |
| Containers | `Card`, `PageHeader`, `SectionHeading`, `Breadcrumbs`, `Collapse`, `Modal`, `SidePanel` | [containers.md](containers.md) |
| Numbers | `Figure`, `Stat`, `StatCells`, `SummaryBar`, `Progress`, `ProgressNote`, the format helpers | [numbers.md](numbers.md) |
| Controls | `Segmented`, `Tabs`, `MonthTabs`, `DateInput`, `TimeInput`, `TimeSegmentInput`, `TimeRangeField`, `DateTimeInput`, `DateTimeRangeField`, `DateRangeControl`, `DateRangeField`, `Select`, `MultiSelect`, `SearchInput`, `SortGroup`, `FiltersMenu`, `Popover`, form fields | [controls.md](controls.md) |
| Stepper | `Stepper`, `Step` | [stepper.md](stepper.md) |
| Grid | `Grid`, `Column`, `Stack`, `Surface`, `AspectRatio`; columns, gutters, nesting, and rows and columns inside a part | [grid.md](grid.md) |
| Page layout | Where each control sits; a list with a details pane | [page-layout.md](page-layout.md) |
| Status | `Badge`, `Chip`, `Notice`, `ErrorText`, `toast`, `announce` | [status.md](status.md) |
| People | `Avatar`, `AvatarStack`, `Person`, `PersonTag`, `PersonList` | [people.md](people.md) |
| Tables | `DataTable`, `Table`, `Tr`, `Td`, `Th`, `Pagination` | [tables.md](tables.md) |
| Data | Chart colors, `BarList`, `Tag`, `Dot` | [data.md](data.md) |
| Text | `Markdown` | [text.md](text.md) |
| Feeds | `FollowScroll`, `Entry`, `SubmitField`, `Dots`; a conversation | [feeds.md](feeds.md) |
| Step list | `StepList` | [step-list.md](step-list.md) |
| Drag and drop | `useSortable`, `useTileGrid`, `SortableList`, `SortableItem`, `BoardColumn`, `Tiles`, `TileCard`, `DragHandle`, `ResizeHandle`; lists, boards and tile grids | [drag-drop.md](drag-drop.md) |
| Choices | `ChipGroup`, `OptionGroup`, `ConfirmInline` | [choices.md](choices.md) |
| Details | `FieldList`, `LinkList`, `Disclosure`, `CopyButton`, `CodeBlock`, `ListButton` | [details.md](details.md) |
| Agents | `AgentChat`, `useAgent`, the component catalog for AG-UI (`@sarvika/drawingbook/ag-ui`) | [agents.md](agents.md) |
| States | `Empty`, `ErrorState`, `ErrorBoundary`, `Spinner`, `PageSkeleton`, `QueryBoundary` | [states.md](states.md) |
| Dark mode | Themes, `ThemeSwitch`, tokens for both themes | [dark-mode.md](dark-mode.md) |
| Motion and loading | Durations, skeletons, page change, dialogs, saving | [motion-loading.md](motion-loading.md) |
| Dashboard | How a dashboard page is put together from these parts | [dashboard.md](dashboard.md) |
| Keyboard | App-wide keys, rules for key handlers, keys of lists, grids, dialogs and menus | [keyboard.md](keyboard.md) |

## Principles

- **Quiet chrome, bright work.** The menu and header recede. The page content is the brightest and highest-contrast part of the screen.
- **Color means something.** Indigo marks the selected item, links, focus and primary data. Green, amber and red mean status only.
- **Few lines, soft lines.** Edges are a hairline ring (8% ink) and a small shadow, not heavy borders. Spacing separates things before lines do.
- **Motion is small and optional.** Color fades, a press shrink and tiny icon moves. Every component documents its motion and loading state, and all movement stops under reduced motion.
- **Always reachable.** Every control works with the keyboard, shows a visible focus ring, and has an accessible name. Touch targets are 44px on phones.
- **Tokens, not values.** Colors, radii, shadows and sizes come from the tokens in `src/styles/tokens.css`. A component never checks the theme; it uses the token.
- **American English.** Labels, messages and help text use American spelling (color, gray, canceled, organization).

## How a component is made

1. Research: how the best products design the component, from official write-ups and from the products themselves.
2. Versions: a few designs built from the research, shown in the library's own colors and states.
3. Choice: one version is picked and refined.
4. Build: the choice is built into the library, tested at desktop and phone width, and its page is written here.

## Tokens

Defined in `src/styles/tokens.css` (light values in `@theme`, dark values in `:root[data-theme="dark"]`), with the motion values and page backgrounds in `src/styles/base.css`. With `tailwind.css` each token is also a Tailwind class (`--color-surface` is `bg-surface`, `--radius-float` is `rounded-float`).

| Group | Tokens |
|---|---|
| Type | `text-xs` 12px, `text-sm` 13px, `text-base` 14px, `text-lg` 16px, `text-xl` 20px, `text-2xl` 24px, `text-3xl` 32px (stat figures), `text-display` 44px (the one big number of a screen). Weights 400, 500, 600. Nothing below 12px |
| Fonts | `font-sans` Geist, `font-mono` Geist Mono |
| Surfaces | `canvas` (the page), `panel` (inset areas, table headings), `surface` (cards), `sidebar`, `hover`, `tonal` (with `-hover`, `-active`) |
| Text | `ink`, `ink-2`, `muted`, `subtle` (5.28:1 on white), `faint` (disabled controls and decoration only) |
| Lines | `line`, `line-soft`, `line-strong`, `hairline` |
| Accent | `accent`, `accent-strong`, `accent-soft` (with `-hover`, `-active`), `accent-ink`, `selection`, `track` |
| Status | `ok`, `warn`, `bad`, each with `-soft` and `-line`; `info-line`; `bad-strong`, `bad-solid` |
| Fills and text on fills | `primary` (with `-hover`, `-active`), `on-primary`, `selected`, `on-selected`, `on-accent`, `on-bad-solid`, `on-fixed`, `on-fixed-muted`, `inverse`, `on-inverse`, `tooltip`, `on-tooltip`, `console`, `on-console`, `on-console-muted`, `scrim` |
| Fields | `field`, `field-bg`, `field-hover`, `field-strong` |
| Loading | `skeleton`, `skeleton-shine` |
| Charts and avatars | `chart-1` to `chart-6`, `chart-axis`, `chart-label`, `chart-neutral`, `avatar-1` to `avatar-7` (`-bg`, `-fg`), `toast`, `toast-line` |
| Shadows | `shadow-float` (menu card, header bar), `shadow-pill`, `shadow-card`, `shadow-card-hover`, `shadow-raised`, `shadow-menu`, `shadow-dialog` |
| Corners | `rounded-chip` 4px (badges, checkboxes), `rounded-control` 8px (inputs, dialogs), `rounded-item` 10px (menu rows, buttons), `rounded-float` 16px (cards, the menu card, the header bar), `rounded-pill` (search fields, tags, filter chips, count badges). Circles use `rounded-full` |
| Motion | `--dur-fast` 120ms, `--dur-base` 200ms, `--dur-slow` 320ms, `--ease-out`, `--ease-spring` (also `MOTION` in `src/lib/motion.ts`) |

The values of both themes are in [dark-mode.md](dark-mode.md).
