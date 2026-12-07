# Buttons and links

Everything a person presses to do something (buttons) or to go somewhere (links). One set of parts in `src/components/ui.tsx`, with the icon motion in `src/styles/base.css`.

## Parts

| Part | Use |
|---|---|
| `Button` | Does something on this page: save, delete, export |
| `IconButton` | A square button with an icon only. It always has a name (`label`) |
| `ButtonLink` | Goes to another page through the app's router, looks like a button |
| `ButtonAnchor` | A plain link that looks like a button, for a file download (not a router route) |
| `MenuButton` | A button that opens a list of actions |
| `TextLink` / `TextAnchor` | A link inside a sentence. Underlined |
| `ArrowLink` | A link to another page on its own line ("Open the report") |

A link goes somewhere. A button does something. `ButtonLink`, `TextLink` and `ArrowLink` go through `RoutingProvider` (see [README.md](README.md)); `ButtonAnchor` and `TextAnchor` are plain anchors.

`MenuButton` takes `label`, `icon`, `items`, `variant`, `size` and `iconOnly` (a square icon button named by `label`). An item is an action (`{ label, icon, onSelect }`, with `checked` for one choice of a set), a router link (`{ label, icon, to }`), a download (`{ label, icon, href, download: true }`) or a heading that starts a group (`{ heading }`). The menu is drawn on the page body, so a card that clips its content does not cut it; it opens below the button, or above it when there is no room below, and follows the button when the page scrolls.

## Look: raised

Buttons are raised surfaces: a white outlined secondary, a near-black primary with a top highlight, soft tinted accent and danger fills. Corners are 10px (`rounded-item`). A button lifts one pixel on hover while its shadow deepens, and sinks and shrinks to 0.97 when pressed.

| Variant | Look | Use |
|---|---|---|
| `primary` | Near-black fill (light in dark mode), a faint top highlight, and a sheen that sweeps across it once on hover | The one main action of an area |
| `secondary` | White fill (`field-bg`), a hairline ring and a soft shadow; the ring and shadow deepen on hover | The default. Everything that supports the main action |
| `ghost` | No fill; a light tint and a faint ring appear on hover | Repeated actions in tables and toolbars |
| `accent` | Soft accent fill with an accent ring | A highlight that is not the main action |
| `danger` | Soft red fill with a red ring | A delete or remove that has a confirm step after it |
| `danger-solid` | Solid red with the same highlight and sheen as the primary | The confirm button of a delete |

The toolbar buttons that are not `Button` (Sort & group, Filters, Columns, Density, the date range) have the secondary look and the same lift and press, and turn soft accent with an accent ring while their panel is open.

### Motion

- **Hover:** lift one pixel (150ms), a deeper shadow and ring; on the primary and danger-solid a sheen crosses the button once (700ms).
- **Press:** the button sinks back and shrinks to 0.97.
- **Icons** (the hook is the `btn` class, rules in `base.css`, with a small overshoot): download nods, plus turns a quarter, upload rises, refresh turns half a circle, settings turns, the bin tilts and grows a little, an arrow slides right, a chevron turns over when the button is open.
- **Working:** after 200ms of waiting the label is replaced by a spinner (at least 400ms, so it never flashes) and the button keeps its width.
- **Done:** a green fill and a check that draws in, for about 1.6 seconds.
- **Reduced motion:** the lift, press, sheen and icon motion are off; fills still change.
- Chosen from three designs (raised, spotlight tonal, pill with glow) compared side by side.

Sizes: small 28px, medium 32px (default), large 40px. Icon-only buttons are squares of the same heights. Icons are 16px (14px in small) with a 6px gap to the label.

Color tokens: `primary`, `primary-hover`, `primary-active`, `field-bg`, `accent-soft`, `accent-soft-hover`, `accent-soft-active`, `bad-soft`, `bad-soft-hover`, `bad-soft-active`, `bad-solid`, `bad-solid-hover`, `on-primary`, `on-bad-solid`.

## Rules

- One primary per area. Style marks the main action, not size.
- Labels start with a verb, in sentence case: "Save changes", "Add person".
- Red appears twice at most in a delete: quiet `danger` to start it, the confirm button to finish it. Reversible deletes use Undo instead of a confirm.
- Icon-only buttons use `IconButton` with a `label`. The label is the accessible name and the hover tooltip (the browser's own tooltip, which a scrolling card cannot clip).
- A button that cannot be used yet stays enabled and says why when pressed. `disabled` is for the time an action runs.

## States

| State | Look |
|---|---|
| Hover | A deeper shadow or fill, 150ms |
| Pressed | One shade darker and a 3% shrink (`scale .97`) |
| Keyboard focus | The shared 2px accent outline with a 2px gap |
| Disabled | 50% opacity (in dark: a quiet gray block with dim text) |
| Loading | See below |
| Done | A green check, see below |

## Motion

All motion stops when the person has asked their computer to reduce motion. Color changes stay.

| What | Motion |
|---|---|
| Color | 150ms ease-out |
| Press | Shrinks to 97%, eases back |
| Plus icon | Turns 90 degrees on hover |
| Arrow | Moves 3px right on hover (buttons and `ArrowLink`) |
| Download icon | Nods once |
| Upload icon | Moves 2px up |
| Settings icon | Turns 60 degrees |
| Trash icon | Tilts 10 degrees and grows 8% |
| Refresh icon | Turns 180 degrees |
| Chevron of an open menu | Turns 180 degrees |

Icons are found by their lucide class (`lucide-plus` and so on, in `base.css`), so a screen needs no extra code for them.

Nothing animates for actions done from the keyboard, for table sorting or filtering, or on every keystroke.

## Loading and done

```tsx
<Button variant="primary" loading={save.isPending} done={save.isSuccess} loadingLabel="Saving" onClick={submit}>Save</Button>
```

- `loading`: the button stays focusable but ignores clicks (`aria-disabled`, `aria-busy`). The spinner shows only after 200ms and stays at least 400ms, so quick actions never flash. The label is hidden, not removed, so the button keeps its width. Screen readers hear `loadingLabel` (default "Working").
- `done`: when it turns true, a green check is drawn (280ms) for 1.6 seconds, then the button returns. Screen readers hear "Done".

## Accessibility

- Medium (32px) and small (28px) are above the 24px WCAG 2.2 minimum target. On phones, rows and fields are 44px.
- Focus is visible on every button and link, and never clipped.
- Links in a sentence are underlined, so color is not the only cue.
- The secondary fill is close to the page background (`canvas`). The label and the ring, not the fill, identify the button.

## Why this design

- Tonal and soft fills are calm in dense tables and toolbars, where many outlined buttons become visual noise. Radix Themes (soft variant), Material 3 (tonal) and GitHub (invisible) use the same idea.
- The near-black primary follows Vercel Geist. Sizes 28/32/40 match Geist, Primer, shadcn/ui and Carbon.
- The pressed state uses a darker fill plus a small shrink. Primer and Radix use a darker fill alone; the shrink is an added cue and is dropped under reduced motion.
- A loading button that stays focusable, keeps its width and blocks a second click is the pattern of Primer, Polaris and Carbon.

## Sources

- Vercel Geist button: https://vercel.com/geist/button
- GitHub Primer button: https://primer.style/product/components/button
- shadcn/ui button: https://ui.shadcn.com/docs/components/button
- Radix Themes button: https://www.radix-ui.com/themes/docs/components/button
- Carbon button usage: https://carbondesignsystem.com/components/button/usage/
- Material 3 buttons: https://m3.material.io/components/buttons/specs
- Apple Human Interface Guidelines, buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- WCAG 2.2 target size (minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- WCAG 2.2 focus appearance and not hidden: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
