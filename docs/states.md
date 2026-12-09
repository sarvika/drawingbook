# States: empty, error, loading

What a screen shows when there is nothing to show, something failed, or it is still loading. Defined in `src/components/ui.tsx` (`Empty`, `ErrorState`, `Spinner`, `PageSkeleton`, `SkeletonShape`, `Skeleton`, `LoadingRegion`, `QueryBoundary`) and `src/components/ErrorBoundary.tsx`.

## Usage

Every place that shows fetched data has four states: loading, error, empty and the data. `QueryBoundary` picks one of them for a query; `Card` takes `loading` and `error` for a card body.

```tsx
<QueryBoundary query={orders} skeleton={<Spinner rows={6} />} errorTitle="Couldn’t load the orders" isEmpty={(d) => d.length === 0} empty={<Empty title="No orders yet" compact />}>
  {(data) => <OrdersTable rows={data} />}
</QueryBoundary>
```

### When to use

- Use these states for every region that loads data: a card body, a table, a panel or a whole page.
- Use `QueryBoundary` when a region shows the result of one query, so the order of the states is decided in one place.
- Use `Refreshing` instead of a loading state when old data is already on screen and the next month, tab or filter is loading.
- Use a `Notice` instead for a problem that does not stop the content from showing, such as being offline.

### Do

- Decide in the order loading, error, empty, data.
- Size the placeholder, the error and the empty message to the region they replace, with `compact` inside a card, table or side panel.
- Keep the rest of the page working when one card or table fails.
- Give each failure and each empty case one clear next step: Try again, Clear filters, Add order.

### Don't

- Don't show "No results" while the data is still loading.
- Don't replace the whole page with an error when only one card failed.
- Don't show a loading placeholder on a refresh; keep the old data and show the card's top line.
- Don't stack a placeholder, an empty message and an error in the same region.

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

### When to use

- Use `Empty` when a region loaded and has nothing to show: first use, a filter that matches nothing, nothing left to do, or no access.
- Use `compact` inside a table, card or side panel, and the roomy default for a page body.
- Use `ErrorState` instead when the data could not be loaded, and a loading placeholder while it is still loading.

### Do

- Write a title that names what is missing ("No orders yet"), and one line that says why or what to do next.
- Pick the `tone` for the reason: `accent` for first use, `gray` for a filter or no access, `ok` for nothing left to do.
- Pass `live` when the message appears after the person changed a filter or a search.
- Start the `action` label with a verb, and keep it to one action and at most one `link`.

### Don't

- Don't blame the person or use exclamation marks.
- Don't use a generic title such as "No data" when the reason is known.
- Don't put more than one action in the message.
- Don't hide the table toolbar or header row behind the message; the message takes the body only.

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

### When to use

- Use `ErrorState` when a card, table or page could not load its data, with `compact` in a card or table and `page` for a whole page.
- Use `page` with `code="404"` for a page that does not exist, and `ErrorBoundary` around a page for a crash.
- Use a `Notice` instead for a problem that leaves the content usable, such as being offline, and field errors for a form.

### Do

- Say what failed in the title ("Couldn’t load the orders") and what to do in the line under it.
- Pass `onRetry` when trying again can work.
- Put an id or a status code in `details`, behind Details, for support.
- Use `tone="warn"` for a partial or temporary problem, and the default `bad` for a failure.

### Don't

- Don't show the raw error message or a stack trace as the text.
- Don't offer Try again when retrying cannot fix the error, such as no access or not found.
- Don't let one failed card replace the whole page.
- Don't show an error and an empty message for the same region.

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

### When to use

- Use `Spinner` for a card body or a table, `PageSkeleton` for a whole page, and `LoadingRegion` around a custom skeleton.
- Use `Card loading` and `Stat loading` for a card or figure that stays mounted while its data arrives.
- Use `Refreshing` or `Card fetching` instead when old data is on screen and only a refresh is running.
- Use `Button loading` or `SaveLine` instead for a save.

### Do

- Pick the `variant` that matches the content (`table`, `list`, `stats`, `chart`, `donut`, `calendar`, `text`), with `rows` and `cols` close to the real ones.
- Pass `onRetry`, so the slow-load line can offer Try again.
- Show the page header at once when its title does not depend on the server, and load only the body.
- Give late sections their own placeholder.

### Don't

- Don't show a placeholder for a fast load; the 200ms wait handles this.
- Don't use a centered spinning icon for a region that has a known shape.
- Don't announce each block; one `label` for the region is enough.
- Don't pass `title` to `PageSkeleton` under a real `PageHeader`.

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
