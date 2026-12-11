<p align="center">
  <a href="https://sarvika.github.io/drawingbook-demo/">
    <img src=".github/banner/banner.png" alt="Drawing Book: React components, design tokens and design guidance for work apps" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sarvika/drawingbook"><img src="https://img.shields.io/npm/v/@sarvika/drawingbook?color=6040E0&label=npm" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/React-19-131316" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-131316" alt="Tailwind CSS v4" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-131316" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://sarvika.github.io/drawingbook-demo/"><b>Demo site</b></a> ·
  <a href="docs/README.md"><b>Design docs</b></a> ·
  <a href="https://www.npmjs.com/package/@sarvika/drawingbook"><b>npm</b></a>
</p>

# @sarvika/drawingbook

React components, design tokens and styles of the Drawing Book design system, for work apps: an app shell, controls,
tables, figures, status messages, loading states and agent chat, with a light and a dark theme.

- **Demo site:** [sarvika.github.io/drawingbook-demo](https://sarvika.github.io/drawingbook-demo/) shows every
  component with a live example, its code, props and tokens.
- **Design docs:** [`docs/`](docs/README.md) has one page per topic: what a part is, how it is built, its states, its
  keyboard behavior and the reasons behind the choices. The docs ship with the package.

## Quick start

```sh
npm install @sarvika/drawingbook
```

Requires React 19. The rich text editor also needs Tiptap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`).

```tsx
import '@sarvika/drawingbook/styles.css'
import { Badge, Button, Card, ConfirmHost, LiveAnnouncer, Toaster, initTheme } from '@sarvika/drawingbook'

initTheme()

export function App() {
  return (
    <>
      <Card>
        <Badge tone="green">Active</Badge>
        <Button variant="primary">New order</Button>
      </Card>
      <Toaster />
      <LiveAnnouncer />
      <ConfirmHost />
    </>
  )
}
```

The tokens name the fonts Geist and Geist Mono. The package does not include the font files; the app loads them.

## Components

| Topic | Parts |
|---|---|
| [App shell](docs/app-shell.md) | `AppShell`, `TopNav`, `CommandPalette`, `AccountMenu`, `ShortcutsDialog` |
| [Buttons and links](docs/buttons.md) | `Button`, `IconButton`, `MenuButton`, `TextLink`, `ArrowLink` |
| [Containers](docs/containers.md) | `Card`, `PageHeader`, `Breadcrumbs`, `Collapse`, `Modal`, `SidePanel` |
| [Grid](docs/grid.md) | `Grid`, `Column`, `Stack`, `Surface`, `AspectRatio` |
| [Controls](docs/controls.md) | `Segmented`, `Tabs`, `Select`, `MultiSelect`, `DateRangeControl`, `SearchInput`, `FiltersMenu`, form fields |
| [Choices](docs/choices.md) | `ChipGroup`, `OptionGroup`, `ConfirmInline` |
| [Stepper](docs/stepper.md) and [step list](docs/step-list.md) | `Stepper`, `Step`, `StepList` |
| [Numbers](docs/numbers.md) | `Figure`, `Stat`, `StatCells`, `SummaryBar`, `Progress`, format helpers |
| [Tables](docs/tables.md) | `DataTable`, `Table`, `Pagination` |
| [Data](docs/data.md) | Chart colors, `BarList`, `Tag`, `Dot` |
| [Status](docs/status.md) | `Badge`, `Chip`, `Notice`, `toast`, `announce` |
| [People](docs/people.md) | `Avatar`, `AvatarStack`, `Person`, `PersonList` |
| [Details](docs/details.md) | `FieldList`, `Disclosure`, `CopyButton`, `CodeBlock` |
| [Text](docs/text.md) and [feeds](docs/feeds.md) | `Markdown`, `FollowScroll`, `Entry`, `SubmitField` |
| [Drag and drop](docs/drag-drop.md) | `SortableList`, `BoardColumn`, `Tiles`, `useSortable`, `useTileGrid` |
| [Agents](docs/agents.md) | `AgentChat`, `useAgent`, the AG-UI component catalog |
| [States](docs/states.md) | `Empty`, `ErrorState`, `ErrorBoundary`, `Spinner`, `PageSkeleton`, `QueryBoundary` |

Guidance that spans components: [foundations](docs/foundations.md), [dark mode](docs/dark-mode.md),
[page layout](docs/page-layout.md), [dashboard](docs/dashboard.md), [motion and loading](docs/motion-loading.md) and
[keyboard](docs/keyboard.md).

## Styles

Import one of the two stylesheets once, at the entry of the app.

**Without Tailwind.** A compiled stylesheet with the tokens, base styles and every class the components use:

```ts
import '@sarvika/drawingbook/styles.css'
```

**With Tailwind v4.** Import the source stylesheet after Tailwind. The app's own markup can then use the same token
classes (`bg-surface`, `text-muted`, `rounded-control`), and Tailwind scans the package for the classes the components
use:

```css
@import "tailwindcss";
@import "@sarvika/drawingbook/tailwind.css" theme(static);
```

`theme(static)` writes every token as a CSS variable, including those no class uses, so `var(--color-…)` works in
custom CSS.

## Theme

The light and dark themes are set by `data-theme` on `<html>`. Call `initTheme()` before the first render; it applies
the stored choice (`localStorage` key `drawingbook-theme`: `light`, `dark` or `system`) and follows the system setting.
`ThemeSwitch` and `useTheme()` change it.

To avoid a flash of the light theme on load, set the attribute in `index.html` before any script runs:

```html
<script>
  (function () {
    var t = null
    try { t = localStorage.getItem('drawingbook-theme') } catch (e) {}
    var dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  })()
</script>
```

## Routing

Components that link or navigate (`AppShell`, `Breadcrumbs`, `CommandPalette`, links in tables) do it through
`RoutingProvider`. Without it, links are plain `<a>` elements and navigation loads the page. With a router, pass its link
component and navigate function:

```tsx
import { Link as RouterLink, useNavigate } from 'react-router'
import { RoutingProvider } from '@sarvika/drawingbook'

function Root({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  return (
    <RoutingProvider link={RouterLink} navigate={(to) => void navigate(to)}>
      {children}
    </RoutingProvider>
  )
}
```

## Hosts

Some components show messages and dialogs through a host rendered once near the root:

```tsx
import { ConfirmHost, LiveAnnouncer, Toaster } from '@sarvika/drawingbook'

<>
  <App />
  <Toaster />
  <LiveAnnouncer />
  <ConfirmHost />
</>
```

## Entry points

| Import | Contents |
|---|---|
| `@sarvika/drawingbook` | Components, hooks and helpers |
| `@sarvika/drawingbook/rich-text` | `RichEditor` and `RichView`. Needs Tiptap; apps that do not import it do not need Tiptap |
| `@sarvika/drawingbook/ag-ui` | The AG-UI adapter for `AgentChat`. Takes an agent from `@ag-ui/client` |
| `@sarvika/drawingbook/styles.css` | Compiled stylesheet, for apps without Tailwind |
| `@sarvika/drawingbook/tailwind.css` | Source stylesheet, for apps that build with Tailwind CSS v4 |
| `@sarvika/drawingbook/meta.json` | Component sources and docs, read by the demo site |

## Development

```sh
npm install
npm run build      # dist/: JavaScript, type declarations, styles.css, tailwind.css, meta.json
npm test
npm run lint
npm run typecheck
```

`dist/meta.json` holds the component sources and the docs; the demo site reads props, code and guidance from it.

## Release

Pushing a version tag publishes the package to npm. The tag must match the version in `package.json`:

```sh
npm version 0.1.1
git push origin main --follow-tags
```

The `Publish package` workflow (`.github/workflows/publish.yml`) runs the type check, lint, tests and build, then
publishes. A prerelease version such as `0.2.0-beta.1` is published under the `next` dist-tag; other versions under
`latest`.

The workflow authenticates with npm trusted publishing, so the repository holds no npm token. The package settings on
npmjs.com (Settings, Trusted publishing) list GitHub Actions, the repository `sarvika/drawingbook` and the workflow
file `publish.yml`.

## Banner

`.github/banner/banner.html` is the source of `banner.png` (this README) and `social-preview.png` (the repository's
social preview, 1280×640). `.github/banner/render.sh` renders both with headless Chrome.

## License

[MIT](LICENSE)
