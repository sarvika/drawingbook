# Foundations

The color, type, corner and shadow tokens every component is built from, defined in `src/styles/tokens.css`, and the icons the components use.

## Color

Colors are semantic tokens named by their role, not their value: `canvas` for the page, `surface` for cards, `panel` for inset areas, `ink`, `muted` and `subtle` for text, `line` for edges, `accent` for selection, links and focus, and `ok`, `warn` and `bad` (each with `-soft` and `-line`) for status. Each token has a light value and a dark value, so a component that uses `bg-surface` or `text-muted` needs no theme check.

The layout and text parts take the tokens as props: `tone` on `Text`, `Icon` and `Surface`, `elevation` and `radius` on `Surface`. With them a screen needs no classes:

```tsx
<Surface padding={4} gap={1}>
  <Text size="sm" tone="muted">Revenue this month</Text>
  <Text size="2xl" weight="semibold" tabular>$48.2k</Text>
</Surface>
```

For an app's own CSS, each token is also a Tailwind class with `tailwind.css` (`bg-surface`, `text-muted`), and `var(--color-surface)` in plain CSS.

The values of both themes are in [dark-mode.md](dark-mode.md).

### When to use

- Use the semantic tokens for every color in a component or page: backgrounds, text, edges and status.
- Use `chart-1` to `chart-6` instead for series in a chart, in that order ([data.md](data.md)).
- Use a raw value only for a color that comes from the data, such as a tag color a person picked, with `on-fixed` text on it.

### Do

- Use `ink` for primary text, `muted` for secondary text and `subtle` for hints; `subtle` still passes 4.5:1 on white and on the canvas.
- Keep `accent` for the selected item, links, focus and primary data.
- Use `ok`, `warn` and `bad` only for status, with their `-soft` fill and `-line` edge for a notice or badge.
- Pair a fill with its text token: `primary` with `on-primary`, `selected` with `on-selected`, `tooltip` with `on-tooltip`.

### Don't

- Don't write hex, `rgb()` or Tailwind palette colors such as `text-gray-500` in a component; they do not change with the theme.
- Don't use `faint` for text a person needs to read; it is for disabled controls and decoration only (2.56:1).
- Don't use green, amber or red to decorate; they mean status.
- Don't check the theme in a component to choose a color; use the token.

## Typography

Text uses eight sizes, from `text-xs` (12px) to `text-display` (44px), each with its own line height, and two families: `font-sans` (Geist) for everything and `font-mono` (Geist Mono) for code and keys. Weights are 400 for body text, 500 (`font-medium`) for labels and controls, and 600 (`font-semibold`) for headings and figures. The `.tabular` class (or Tailwind's `tabular-nums`) lines up digits in columns.

| Token | Size | Used for |
|---|---|---|
| `text-xs` | 12px | Hints, badges, captions |
| `text-sm` | 13px | Table cells, form labels |
| `text-base` | 14px | Body text and inputs |
| `text-lg` | 16px | Section titles |
| `text-xl` | 20px | Small headings |
| `text-2xl` | 24px | Page titles |
| `text-3xl` | 32px | The figure of a stat block |
| `text-display` | 44px | The one big number on a screen |

`Text` and `Heading` set these from props, so a screen needs no type classes. `Text` takes `size`, `tone` (`ink`, `ink-2`, `muted`, `subtle`, `faint`, `accent`, `ok`, `warn`, `bad`), `weight` (`regular`, `medium`, `semibold`), `mono`, `tabular`, `truncate`, `align` (`start`, `center`, `end`) and `as` (default `span`). A prop left out comes from the parent, so `<Text tone="muted">` inside a paragraph changes only the color. `Heading` renders `h1` to `h6` from `level`, semibold in `ink`; the level sets the default size: 24px for a page title (1), 14px for a card or section title (2), 13px for a group (3), 12px below that. `size` changes the look without changing the outline.

```tsx
<Stack gap={1}>
  <Heading level={2}>Order 1042</Heading>
  <Text size="sm" tone="muted">Placed on March 3 · <Text mono>INV-1042</Text></Text>
  <Text size="3xl" weight="semibold" tabular>$1,240.00</Text>
</Stack>
```

### When to use

- Use the size tokens for all text, chosen by role from the table above.
- Use `text-3xl` only for stat figures and `text-display` only for the one main number of a screen.
- Use `font-mono` for code, keys and identifiers, not for numbers; use tabular digits for those.
- Use `Heading` for a title that names the content under it, so it is in the page's outline, and `Text` for the rest.

### Do

- Keep body text at `text-base` and table cells at `text-sm`.
- Use weight to set a heading apart before size: `font-semibold` at the same size is often enough.
- Use tabular digits for numbers that line up in a table, a stat row or a counter that changes.
- Load the Geist and Geist Mono font files in the app; the package names them but does not include them.

### Don't

- Don't set text below 12px.
- Don't use weights other than 400, 500 and 600, such as `font-bold` or `font-light`.
- Don't use pixel sizes such as `text-[15px]`; pick the nearest token.
- Don't use `text-display` more than once on a screen.
- Don't pick a heading level for its size; pick it for the outline and set `size`.

## Shape and elevation

Corners come from four radius tokens: `rounded-chip` (4px) for badges and checkboxes, `rounded-control` (8px) for inputs and dialogs, `rounded-item` (10px) for menu rows and buttons, and `rounded-float` (16px) for cards, the menu card and the header bar, and `rounded-pill` for pill-shaped controls such as search fields, tags, filter chips and count badges. Circles such as avatars, dots and spinners use `rounded-full`. Elevation comes from shadow tokens rather than borders: `shadow-card` for cards (with `shadow-card-hover` on clickable ones), `shadow-float` for the floating menu card and header bar, `shadow-pill` for pill-shaped controls such as filters and the submit field, `shadow-menu` for menus and popovers, `shadow-dialog` for dialogs, and `shadow-raised` for a fixed menu lifted above the page.

### When to use

- Use the radius token that matches the part's kind, so parts of the same kind have the same corners across the app.
- Use a shadow token to separate a surface from the canvas: a card, a menu or a dialog.
- Use a `line` border instead for a divider inside a surface, such as between table rows or list items.

### Do

- Give a card `rounded-float` and `shadow-card`, and no border.
- Give menus and popovers `shadow-menu` and dialogs `shadow-dialog`, so a surface's height above the page matches its role.
- Use `shadow-card-hover` only on a card that is clickable as a whole.
- Give a part nested in a rounded surface a smaller radius than the surface around it.

### Don't

- Don't use Tailwind's own radii such as `rounded-md` or `rounded-lg`; use the tokens.
- Don't add a border and a shadow to the same card.
- Don't stack shadows by nesting cards; a section inside a card uses `panel` or a `line` divider.
- Don't write a custom `box-shadow`; the shadow tokens have dark values that keep edges visible.

## Icons

Icons come from [Lucide](https://lucide.dev) (`lucide-react`), a dependency of the package. Props that take an icon, such as `icon` on `Button`, `IconButton`, `NavItem`, `MenuButton`, `Card` and `Badge`, take the component itself (`LucideIcon`), not an element: `icon={Package}`. The part sizes and colors it. An icon is a line drawing in `currentColor`, so it takes the color of its text.

An icon on its own, outside those parts, is an `Icon`: `size`, `tone` (`icon`, `ink`, `ink-2`, `muted`, `subtle`, `faint`, `accent`, `ok`, `warn`, `bad`), `strokeWidth`, and `label` when it carries meaning that no text beside it gives. Without `label` it is hidden from screen readers.

| Size | `size` | Where |
|---|---|---|
| 10px | `2xs` | Small badges |
| 12px | `xs` | Badges, checkmarks in lists |
| 14px | `sm` | Small buttons, chevrons beside a label |
| 16px | `md` | Buttons, menu rows, menu items, card titles (the default) |
| 20px | `lg` | The menu and search buttons of the header bar |

Stroke width is Lucide's 2 by default. Navigation (the side menu, the header bar and the account menu) uses 1.6, menus and card titles 1.9, and status marks such as a done step 2. Icon color is `icon` in navigation and on gray badges, `subtle` in menus and card titles, and a status color (`ok`, `bad`, `warn`, `accent`) when the icon carries the status. Buttons move some icons on hover, found by their Lucide class (see [Buttons](buttons.md)).

`IconMark` is an icon on a filled circle or square: the avatar of an agent or a feed event, a brand logo, the mark of a file type. It takes `size` (20 to 48px, default 28), `variant` (`soft` or `solid`), `tone` (`accent`, `gray`, `ok`, `warn`, `bad`) and `shape` (`circle` or `square`).

```tsx
import { Boxes, Check, Download, Package, Sparkles } from 'lucide-react'

<Button icon={Download}>Export</Button>
<IconButton label="Open order" icon={Package} />
<Badge tone="green" icon={Check}>Paid</Badge>
<Icon icon={Package} tone="subtle" />
<IconMark icon={Sparkles} />
<Brand name="Acme" logo={<IconMark icon={Boxes} size={32} variant="solid" shape="square" />} />
```

### When to use

- Use an icon beside a label when it helps people find the item at a glance, such as in the side menu or a menu of actions.
- Use an icon alone only in an `IconButton`, where the `label` names it, and where the action is clear from the icon, such as close, delete or more.
- Use an icon in a badge or a status line when the icon carries the status together with its color.

### Do

- Pass icons to the `icon` prop of a part, or size them with `Icon`'s `size`, matched to the text beside them.
- Leave `label` off an icon next to a text label, so a screen reader reads the label once.
- Give each item of the side menu a different icon, so the folded menu tells them apart.
- Use the same icon for the same thing across the app: one icon for orders, one for people.

### Don't

- Don't mix icon sets; use Lucide icons only, so stroke and corners match.
- Don't set an icon's color with a hex value; use a text color token, so it follows the theme.
- Don't use an icon as the only sign of a state; pair it with text or a tooltip.
- Don't put an icon on every button of a row; keep icons for the actions people look for.
