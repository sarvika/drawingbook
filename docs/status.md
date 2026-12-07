# Status: badges, chips, notices, toasts

How the library tells people the state of something. Defined in `src/components/ui.tsx` (`Badge`, `Chip`, `Notice`, `ErrorText`, `LiveAnnouncer`, `announce`), `src/lib/toast.ts` (`toast`) and `src/components/Toaster.tsx` (`Toaster`).

## Rule

Status is always words. A color, an icon or a dot repeats the meaning but never carries it alone (WCAG 1.4.1).

## Badge, chip or tag

| | Badge | Chip | Tag |
|---|---|---|---|
| What it is | The state of a thing, or a role | Something to act on: a filter that is on, or a choice | A named record: a team, a category |
| Interaction | None | Removes (×) or toggles | None (a link around it is fine) |
| Color | A status tone: gray, indigo, green, amber, red | None; indigo only when selected | The record's own color, as a dot or square |
| Look | Small pill, 16 to 24px, dot or icon | White pill, 20 to 32px, with × or a check | Plain text with a color mark, never a pill |
| Example | "Paid", "Overdue", "Owner" | "Status: Open ×", a stage picker | "● Website WEB" |

If it does nothing when clicked and is not a record, it is a badge. If its color is the record's, it is a tag.

## Badge

A short label for a state or a role, with a dot or an icon of the tone. 20px high by default, 12px medium text.

```tsx
<Badge tone="amber">Due soon</Badge>
<Badge tone="green" variant="soft">Paid</Badge>
<Badge tone="red" variant="solid" shape="square">Overdue</Badge>
<Badge tone="indigo" icon={Star}>Owner</Badge>
```

| Tone | Dot | Use |
|---|---|---|
| `gray` | gray | A plain fact: a role, "Inactive" |
| `indigo` | accent | A category or highlight: "Owner" |
| `green` | green | Done or healthy: "Paid" |
| `amber` | dark amber | Needs attention: "Awaiting approval" |
| `red` | red | A problem: "Overdue" |

| Variant | Look | Use |
|---|---|---|
| `outline` | White pill, thin edge; the dot or icon carries the tone | The default: states in tables and lists |
| `soft` | Tinted fill with a matching edge; text in the tone | A state that should read at a glance, such as in a header |
| `solid` | Strong fill, light text (dark text on light fills in dark mode) | One badge on a page that must stand out |

| Prop | Effect |
|---|---|
| `size` | `sm` (16px), `md` (20px, the default), `lg` (24px, 13px text) |
| `shape` | `pill` (the default) or `square`, with 4px corners |
| `dot` | On by default; `dot={false}` shows the text alone |
| `icon` | A Lucide icon in place of the dot (10, 12 or 14px by size) |

- Keep it to a word or three. Nothing shows while the status is not known yet (no placeholder).
- The dot fades to a new tone in 150ms. It does not flash, pulse or count.
- The dot uses the dark amber (`warn`, 5:1 on white). A light amber would fail the 3:1 rule for non-text.
- On a soft or solid badge the dot and icon take the text color.
- A count on a menu item is a separate small amber pill with tabular figures. It has no live region of its own.

## Chip

Something to act on in a pill: a filter that is on, which the × takes off, or a choice that a click switches on and off. A white pill with a thin edge, 24px high by default, 12px medium text. A chip always has `onRemove`, `onClick` or both; the types require it.

```tsx
<Chip label="filter Status: Open" onRemove={clear}>Status: Open</Chip>
<Chip leading={<Avatar name={p.name} size={20} />} onRemove={clear}>{p.name}</Chip>
<Chip selected={on} onClick={toggle}>Open</Chip>
```

| Prop | Effect |
|---|---|
| `onRemove` | Adds the round remove button |
| `onClick`, `selected` | Makes the chip a toggle button (`aria-pressed`); a selected chip shows a check and the soft indigo fill |
| `icon` | A Lucide icon before the text (12, 14 or 16px by size), in the icon gray |
| `leading` | Any element before the text instead, such as a small `Avatar` or a color swatch |
| `size` | `sm` (20px), `md` (24px, the default), `lg` (32px, 13px text) |

- A chip has no tone. The selected state is its only color, so a row of chips never reads as a row of statuses.
- Only one of `leading` and `icon` shows, in that order; a selected chip shows its check instead.
- A removed chip closes in 150ms (fade and width).
- Focus moves to the next chip, or the previous, so it is never lost.
- "Removed filter Status: Open" is announced once, politely.
- Delete or Backspace on a focused chip removes it. The remove button is named "Remove" plus `label`, or plus the text when `label` is not given.
- Keyboard focus on a button inside the chip outlines the whole chip, since the pill clips its contents.

## Notice

A white raised card with a tinted icon tile, a bold title, an optional line, an action on the right and an optional dismiss.

```tsx
<Notice tone="warn" title="3 invoices are past their due date" action={<Button size="sm">Review</Button>}>
  Send a reminder or mark them as paid.
</Notice>
<Notice tone="ok" variant="soft" title="Every order is shipped" />
<Notice tone="bad" variant="solid" title="Payments are paused" />
```

| Variant | Look | Use |
|---|---|---|
| `card` | White raised card, tinted icon tile | The default: a notice that sits on a page background |
| `outline` | White, no shadow, an edge of the tone, tinted icon tile | A notice inside a card or panel, where a shadow would stack |
| `soft` | Tinted fill with a matching edge, the icon in the tone | A notice that should read at a glance, such as at the top of a form |
| `solid` | Strong fill, light text (dark text on light fills in dark mode) | One notice on a page that must stand out, such as a service outage |

| Prop | Use |
|---|---|
| `tone` | `info`, `warn`, `ok`, `bad`, `neutral` (picks the icon and its colors) |
| `variant` | `card` (the default), `outline`, `soft` or `solid` |
| `icon` | Another icon in the tile |
| `action` | A button at the right |
| `compact` | The small form for errors inside forms and dialogs |
| `alert` | A blocking error: announced at once (`role="alert"`). Otherwise `role="note"` |
| `appear` + `announce` | A notice that shows after the page loaded: it opens in 200ms and the text is announced once, politely |
| `onDismiss` (`dismissLabel`) | Shows a Dismiss button. It closes in 150ms and focus moves to the next control on the page |

- Every variant works with `compact`, `action`, `onDismiss` and `alert`. On a solid notice the dismiss button takes the text color.
- Use one variant per page area, so notices next to each other differ only by tone.
- On a page's first render a notice is simply there: no animation, no announcement.
- `ErrorText` is a compact `bad` notice with `alert`, so form errors are announced. It turns a bare HTTP status word from the server into a sentence.
- Use a notice for something that stays true until it is dealt with: a document ready to download, warnings from an import, a period that is locked, a request that was refused.

## Toast

Bottom right, white raised card, 16px corners, a colored icon, a close button, three at most. Success, warning and info leave after 4 seconds; errors after 10 seconds. The timer waits while the pointer is on the toast or the tab is hidden. Toasts are never the only place a result shows.

```tsx
import { Toaster, toast } from 'drawingbook-react'

<Toaster />                     // once, at the root of the app

toast.success('Invoice sent')
toast.error('Could not save the order')
```

`toast` has the calls of Sonner (`toast()`, `success`, `warning`, `info`, `error`, `dismiss`); only `error` changes the timing. `Toaster` uses the `toast` and `toast-line` tokens, so it follows the theme. Sonner's own container is a polite live region that exists from the start. `LiveAnnouncer` (one polite region) says chip removals and appearing notices; `announce(text)` sends any other message to it.

## Motion

All motion stops under reduced motion (the toast and the notice then appear and go at once).

| What | Motion |
|---|---|
| Badge tone | Color fades in 150ms |
| Chip remove | 150ms fade and close |
| Chip press (toggle) | Shrinks to 0.97 |
| Notice that appears later | 200ms open, 150ms close, height and fade |
| Toast | Sonner: rises and fades in, leaves in 200ms |

Never animated: counts changing, shake or pulse on errors, a flash when a tone changes, a notice on first render, anything infinite.

## Accessibility

- Text on its tint or on white passes 4.5:1 (ok 4.76, warn 4.75, bad 5.91 on their tints; ink and `muted` on white far above). A solid badge or notice uses the same pairs as the solid buttons, or the page surface color on the green and amber fills. Text on a soft notice is `ink` and `ink-2`.
- A notice with a dismiss button names it ("Dismiss", or `dismissLabel`). After it, focus moves to the next control.
- Only a blocking error uses `role="alert"`; do not combine it with a live region.
- A live region must exist before it is filled. Mount `LiveAnnouncer` and `Toaster` once at the root of the app.

## Why this design

- A neutral pill with a colored dot keeps a dense table calm and keeps the words readable in ink. Linear and Carbon's status tags work the same way; this was not measured on Linear.
- A white card with a tinted icon tile matches the card style of the rest of the library, so a notice reads as part of the page, not a bar across it.
- Not announcing a notice that is already on the page when it loads follows Primer's banner guidance. Moving focus after a dismiss follows the same page.
- Toast timing follows Sonner (4 seconds, pause on hover) and WCAG 2.2.1.

## Sources

- shadcn/ui badge and alert (measured live): https://ui.shadcn.com/docs/components/badge
- Radix Themes badge and callout (measured live): https://www.radix-ui.com/themes/docs/components/badge
- Vercel Geist note: https://vercel.com/geist/note
- Primer banner accessibility: https://primer.style/components/banner/accessibility
- Carbon notification usage: https://carbondesignsystem.com/components/notification/usage/
- Sonner styles and source: https://raw.githubusercontent.com/emilkowalski/sonner/main/src/styles.css
- Live regions (MDN): https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- Status messages (WCAG 4.1.3): https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
- Pause, stop, hide (WCAG 2.2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- Timing adjustable (WCAG 2.2.1): https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html
