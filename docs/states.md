# States: empty, error, loading

What a screen shows when there is nothing to show, something failed, or it is still loading. Defined in `src/components/ui.tsx` (`Empty`, `ErrorState`, `Spinner`, `PageSkeleton`, `SkeletonShape`, `Skeleton`, `LoadingRegion`, `QueryBoundary`) and `src/components/ErrorBoundary.tsx`.

## Order

A screen decides in one order: **loading, then error, then empty, then the data.** "No results" is never shown while loading, and an error replaces the empty message. `QueryBoundary` decides this in one place for a query.

## Empty

A small picture, a title that says what is missing, one line that says why or what to do next, then one action and at most one link.

```tsx
<Empty icon={PackagePlus} title="No orders yet" action={<Button variant="primary">Add order</Button>} link={<TextLink to="/help/orders">How orders work</TextLink>}>
  Add your first order to see it here.
</Empty>
```

The picture is a tilted tinted card behind a white card with the icon (`Inbox` by default), and two small dots. It is decoration (hidden from screen readers). Roomy by default (a 112px picture, 48px padding); `compact` is the small form for a table or a side panel (84px picture, 32px padding).

| Reason | Tone | Message | Action |
|---|---|---|---|
| First use | `accent` (default) | What to do first ("No orders yet") | The way to start ("Add order") |
| A filter matches nothing | `gray` + `live` | "No orders match these filters" | "Clear filters", next to the controls |
| Nothing left to do | `ok` | "You're up to date" | None needed |
| No access | `gray` | "You don't have access to this report", says who can grant it | "Go back" |

- `live` announces the message once, politely, because it appears after the person changed a filter. A message that is there when the page opens is not announced.
- Copy: sentence case, no exclamation marks, no blame, specific over generic, the action starts with a verb.
- In a table the toolbar and the header row stay and the message takes the body. The body keeps its minimum height, so the layout does not jump when data arrives. `DataTable` shows "No rows match" with Clear search when a search finds nothing, and `empty` when there are no rows.

## Error

`ErrorState` has the same shape as `Empty` with a red (or amber, `tone="warn"`) picture (`CloudOff` by default).

```tsx
<ErrorState title="Couldn’t load the orders" onRetry={refetch} details="Request 7f3a-91c2 · 503">
  Your data is safe. Try again in a moment.
</ErrorState>
```

| Kind | How |
|---|---|
| A card or table failed | `compact`, inside the card (a `Card` with `error` uses it). The rest of the page keeps working |
| A whole page | `page`: the title is the page's `h1` and takes focus |
| Not found | `page` with `code="404"`, "Page not found" and a way home (`actions`) |
| A crash | `ErrorBoundary` around the page: "Something went wrong", Reload the page, and a link home. The error id and message are behind "Details". AppShell keys the page by path, so opening another page starts with a fresh boundary |
| Offline | A `Notice` above the page while the browser is offline, with `appear` and `announce`, removed when the connection returns |

- An error is announced at once (`role="alert"`).
- Technical detail (`details`: an id, a status) sits behind **Details**, so it is there for support and out of the way for everyone else.
- A small muted code (`code="404"`) may sit above the title on a whole page.
- `onRetry` adds Try again (`retryLabel`); `actions` adds a second action, such as a way home.

## Loading

```tsx
<Spinner rows={4} onRetry={refetch} />      // card body or table
<PageSkeleton cards={4} blocks={1} />        // a whole page
```

(`Spinner` is the gray-shapes placeholder: it draws a `SkeletonShape`, `variant` `table` by default.)

- **Wait:** nothing shows for the first 200ms. The space is reserved, so nothing jumps when the placeholders appear. A fast load never flashes gray boxes.
- **Shape:** gray blocks of the size of the real content, in the raised card style: a circle for a person, blocks for figures, lines of different widths for text.
- **Announcement:** the whole region says "Loading" once (`label`), not once per block. It is marked `aria-busy` while it shows.
- **Slow:** after 10 seconds a line says "Still loading… this is taking longer than usual" and offers Try again when `onRetry` is passed.
- **Motion:** the shimmer is 1.8 seconds, three sweeps, then still. It is a static gray under reduced motion.
- **Refresh:** a refresh keeps the old data and shows the card's thin top line after 1 second (`Card fetching`). It is not a loading placeholder.
- **Minimum time:** the "kept for at least 400ms" rule belongs to `Card loading` and `Stat loading` (which waits 300ms before it shows), which stay mounted while the data arrives. `Spinner` and `PageSkeleton` are removed the moment the data is there, so they have the wait only.

## Accessibility

- A screen reader hears one "Loading", then the content. An error or a "no results" after an action is announced once.
- On a whole page after navigation, focus goes to the heading.
- The picture is decoration. The title and the line carry the meaning.
- Color is never the only cue: the tile tint comes with an icon and words.

## Why this design

- Nothing under about a second, shapes that match the final layout, and no frame-only skeletons follow Nielsen Norman Group and Primer. Keeping old data on a refresh is TanStack Query's documented pattern.
- The waits of 200 and 300ms, the 2px refresh line and the 10 second hint are design choices. The research found no source that gives those numbers.
- Four reasons for emptiness, each with its own message and action, follow Carbon's empty state types and Atlassian's content guidance.
- The shimmer stops under reduced motion, as it does in Primer and Carbon.

## Sources

- Skeleton screens (Nielsen Norman Group): https://www.nngroup.com/articles/skeleton-screens/
- Response times (Nielsen Norman Group): https://www.nngroup.com/articles/response-times-3-important-limits/
- Error message guidelines (Nielsen Norman Group): https://www.nngroup.com/articles/error-message-guidelines/
- Primer loading pattern: https://primer.style/product/ui-patterns/loading/
- Primer blankslate: https://primer.style/product/components/blankslate/
- Carbon empty states: https://carbondesignsystem.com/patterns/empty-states-pattern/
- Carbon loading pattern: https://carbondesignsystem.com/patterns/loading-pattern/
- Atlassian empty state content: https://atlassian.design/foundations/content/designing-messages/empty-state
- shadcn/ui empty: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/empty.tsx
- TanStack Query background fetching: https://tanstack.com/query/latest/docs/framework/react/guides/background-fetching-indicators
- Layout shift (web.dev): https://web.dev/articles/cls
- Pause, stop, hide (WCAG 2.2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
