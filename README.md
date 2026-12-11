# @sarvika/drawingbook

React components, design tokens and styles of the Drawing Book design system. The design guidance for each component
is in `docs/`; the demo site, [sarvika.github.io/drawingbook-demo](https://sarvika.github.io/drawingbook-demo/), shows
every component with its code, props and tokens.

Requires React 19. The rich text editor also needs Tiptap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`).

## Install

The package is published to npm as `@sarvika/drawingbook`:

```sh
npm install @sarvika/drawingbook
```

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

## Usage

```tsx
import { Button, Badge, AppShell } from '@sarvika/drawingbook'
import { RichEditor, RichView } from '@sarvika/drawingbook/rich-text'
```

The rich text editor has its own entry, so apps that do not use it do not need Tiptap.

## Development

```sh
npm install
npm run build      # dist/: JavaScript, type declarations, styles.css, tailwind.css, meta.json
npm test
npm run lint
npm run typecheck
```

`dist/meta.json` holds the component sources and the docs; the demo site reads props, code and guidance from it.
