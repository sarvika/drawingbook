# drawingbook-react

React components, design tokens and styles of the Drawing Book design system. The design guidance for each component
is in `docs/`; the demo site (`drawingbook-demo`) shows every component with its code, props and tokens.

Requires React 19. The rich text editor also needs Tiptap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`).

## Install

The package is published to GitHub Packages as `@sarvika/drawingbook-react`. Add an `.npmrc` to the app that points
the `@sarvika` scope at that registry:

```
@sarvika:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` must be a token with the `read:packages` scope. Then install it under the alias `drawingbook-react`, so
imports stay `from "drawingbook-react"`:

```sh
npm install drawingbook-react@npm:@sarvika/drawingbook-react
```

## Release

Pushing a version tag publishes the package. The tag must match the version in `package.json`:

```sh
npm version 0.1.1
git push origin main --follow-tags
```

The `Publish package` workflow (`.github/workflows/publish.yml`) runs the type check, lint, tests and build, then
publishes.

## Styles

Import one of the two stylesheets once, at the entry of the app.

**Without Tailwind.** A compiled stylesheet with the tokens, base styles and every class the components use:

```ts
import 'drawingbook-react/styles.css'
```

**With Tailwind v4.** Import the source stylesheet after Tailwind. The app's own markup can then use the same token
classes (`bg-surface`, `text-muted`, `rounded-control`), and Tailwind scans the package for the classes the components
use:

```css
@import "tailwindcss";
@import "drawingbook-react/tailwind.css" theme(static);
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
import { RoutingProvider } from 'drawingbook-react'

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
import { ConfirmHost, LiveAnnouncer, Toaster } from 'drawingbook-react'

<>
  <App />
  <Toaster />
  <LiveAnnouncer />
  <ConfirmHost />
</>
```

## Usage

```tsx
import { Button, Badge, AppShell } from 'drawingbook-react'
import { RichEditor, RichView } from 'drawingbook-react/rich-text'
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
