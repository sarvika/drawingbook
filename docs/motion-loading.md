# Motion and loading

How the library moves and what it shows while it waits. The motion values are in `src/styles/base.css` (`--dur-*`, `--ease-*`) and `src/lib/motion.ts` (`MOTION`). All movement stops under `prefers-reduced-motion`; skeletons then stay as still gray shapes.

## Usage

Motion in the library is short and tied to a change of state: something arrives, opens, closes or loads. Components carry their own motion; an app adds its own through the duration and curve tokens (`--dur-*`, `--ease-*`) and `MOTION`.

### When to use

- Use motion to show where something came from or went: a page change, a dialog opening, a row arriving, a figure changing value.
- Use a skeleton for a wait of more than 200 ms, `Refreshing` when old data stays on screen, and `Button loading` or `SaveLine` for a save.
- Use no motion for changes the person makes many times in a row, such as typing or a field growing with its text.

### Do

- Animate only `transform` and `opacity`.
- Use the duration tokens: 120 ms for small things, 200 ms for most, 320 ms for large; nothing over 500 ms.
- Make leaving faster than entering, and keep a closing element on screen with `usePresence` until its exit ends.
- Check `useReducedMotion` in animation written in script, and make the change instant when it is on.

### Don't

- Don't animate `width`, `height`, `top` or other properties that make the page reflow.
- Don't replay a chart or count-up animation on a refresh.
- Don't loop an animation without end; the shimmer stops after three sweeps.
- Don't add motion that delays the person from using the content.

## Principles

| Rule | Value |
|---|---|
| A skeleton shows only after the wait lasts | 200 ms (`MOTION.skeletonDelay`; a fast load never flashes) |
| Once shown, a skeleton stays at least | 400 ms (`MOTION.skeletonMin`, in `Card` and `Stat`) |
| Durations | 120 ms small, 200 ms most things, 320 ms large; nothing over 500 ms |
| Curves | ease-out `(0.2, 0, 0, 1)`; spring `(0.34, 1.4, 0.5, 1)` for things that settle |
| Animated properties | `transform` and `opacity` only |
| Skeleton shape | The same size and layout as the real content, so nothing moves when it arrives |
| Shimmer | A soft band, 1.8 s per sweep, three sweeps, then still |
| Revisit | Cached data shows first; no skeleton |

These numbers are design choices. Nielsen Norman Group gives the thresholds for when to use a skeleton (nothing under about a second, a skeleton for a whole page under about ten seconds) and web.dev the rule to animate only `transform` and `opacity`. No source gives shimmer speed, the 200 and 400 ms values or the spring curve.

## Page change

- `AppShell` keys its `<main>` by path, so a new page rises 8 px and fades in over 200 ms (`.page-in`).
- After a page change the app moves the window to the top and the focus to the page heading. `base.css` draws no focus ring on a focused `h1`, since it is not a control. A change of only the month or a filter does not move focus.
- Pages that load their data open at once with a skeleton shaped like their content.

## Skeletons

`SkeletonShape` in `ui.tsx` draws the shape of what is loading: `table`, `list`, `stats`, `chart`, `donut`, `calendar` or `text` (`rows`, `cols`). Text lines of different widths are used, not solid bars. `Skeleton` is one gray block: `shape` is `line` (12px high, the full width), `block` (64px high) or `circle` (32px, for an avatar), and `width` and `height` take pixels or a CSS length (`<Skeleton width={160} height={16} />`). `Spinner` draws a shape inside a card body, `PageSkeleton` a stats row and table cards, and `LoadingRegion` is the frame for a custom layout (it adds the 200 ms wait, the reserved height and one "Loading" announcement).

```tsx
<Card title="Orders" loading={q.isLoading} skeleton={<SkeletonShape variant="table" rows={6} cols={5} />}>…</Card>
<LoadingRegion minHeight={300}><MyCustomSkeleton /></LoadingRegion>
```

- `PageSkeleton` draws a title bar only with `title`, for a page with no header of its own. Under a real `PageHeader` it would double the title.
- A page whose title does not depend on the server shows its header at once and skeletons only the body.
- Late sections get their own placeholder, so they do not push the page down when they arrive.

## Month, tab and filter changes

Keep the old data on screen while the next month loads (TanStack Query's `placeholderData: keepPreviousData`). `Refreshing` (`active`) dims it to 60%, marks it busy and blocks clicks on it, so no one edits last month's numbers by mistake. It stacks its children 24px apart, as a page does; `gap` changes that on the scale of `Stack`. `QueryBoundary` does the same dimming when the query reports `isPlaceholderData`.

## Figures and charts

A figure (`Figure`, used by `Stat` and `StatCells`) counts up to its value over 700 ms with an ease-out curve: from zero the first time it shows, and from the old value when it changes. It keeps its prefix, grouping, decimals and suffix (`$490.00`, `17.0`). Screen readers read the final value at once, and under reduced motion the value shows as it is. A value that is not a number fades in from 20% in 150 ms when it changes.

Charts animate once, when they first show with data; nothing replays on refresh (see [data.md](data.md#motion)).

## Dialogs, menus and panels

Entering: the backdrop fades in over 120 ms and the card rises 8 px and settles over 200 ms (`.overlay-in`, `.dialog-in`). Menus, selects and the account menu fade in with a 3 px rise (`.menu-in`, 160 ms); lists and popovers open from their control with a short scale (`.list-in`, `.pop-in`, 160 ms).

Leaving: everything animates out, faster than it came in (120 ms for dialogs and 110 ms for menus and lists), and cannot be clicked meanwhile. `usePresence(open)` in `lib/motion.ts` keeps the element on screen for that moment; give it `data-closing={closing || undefined}`. The side panel plays its own exit (180 ms slide or fade) and only then calls `onClose`. Under reduced motion everything leaves at once.

## Table rows

The shared `Tr` rows rise 4 px and fade in over 200 ms, the first eight 30 ms apart (`.row-in`). A row that appears later just fades in. Under the pointer one highlight glides from row to row; rows have no hover color of their own ([tables.md](tables.md#smoothness)).

## Saving

- `Button` `loading`: a small ring after 200 ms, the label stays the same, clicks are ignored, the ring stays at least 400 ms. Use it instead of swapping the label to "Saving…".
- `SaveLine` (`kind="saving"` or `"saved"`): a status line with a spinning ring and then a drawn check, each state fading in over the last. Put it in a save bar or the footer of a form.

## Pieces

| Piece | Use |
|---|---|
| `QueryBoundary` | One place for loading, error, empty and data of a query (`query`, `skeleton`, `errorTitle`, `isEmpty`, `empty`, `children(data)`) |
| `Refreshing` | Old data kept while the next loads |
| `LoadingRegion` | Frame for a custom skeleton |
| `SkeletonShape`, `Skeleton`, `Spinner`, `PageSkeleton` | The shapes |
| `useReducedMotion`, `MOTION`, `usePresence` | For animation written in script |
| `SaveLine` | A save line |

## Not built yet

- Exit animation for the date and month pickers.
- Animated removal of a table row (a removed row disappears at once) and animated reorder.

## Sources

- Skeleton screens (Nielsen Norman Group): https://www.nngroup.com/articles/skeleton-screens/
- Response times (Nielsen Norman Group): https://www.nngroup.com/articles/response-times-3-important-limits/
- Animation duration (Nielsen Norman Group): https://www.nngroup.com/articles/animation-duration/
- Animations and performance (web.dev): https://web.dev/articles/animations-guide
- Cumulative layout shift (web.dev): https://web.dev/articles/cls
- Pause, stop, hide (WCAG 2.2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- Optimistic updates and placeholder data (TanStack Query): https://tanstack.com/query/latest/docs/framework/react/guides/placeholder-query-data
