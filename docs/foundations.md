# Foundations

The color, type, corner and shadow tokens every component is built from, defined in `src/styles/tokens.css`.

## Color

Colors are semantic tokens named by their role, not their value: `canvas` for the page, `surface` for cards, `panel` for inset areas, `ink`, `muted` and `subtle` for text, `line` for edges, `accent` for selection, links and focus, and `ok`, `warn` and `bad` (each with `-soft` and `-line`) for status. Each token has a light value and a dark value, so a component that uses `bg-surface` or `text-muted` needs no theme check. With `tailwind.css` every token is a Tailwind class; in plain CSS it is `var(--color-surface)`.

```tsx
<div className="rounded-float bg-surface p-4 text-ink shadow-card">
  <p className="text-sm text-muted">Revenue this month</p>
</div>
```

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

### When to use

- Use the size tokens for all text, chosen by role from the table above.
- Use `text-3xl` only for stat figures and `text-display` only for the one main number of a screen.
- Use `font-mono` for code, keys and identifiers, not for numbers; use tabular digits for those.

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

## Shape and elevation

Corners come from four radius tokens: `rounded-chip` (4px) for badges and checkboxes, `rounded-control` (8px) for inputs and dialogs, `rounded-item` (10px) for menu rows and buttons, and `rounded-float` (16px) for cards, the menu card and the header bar. Pills and avatars use `rounded-full`. Elevation comes from shadow tokens rather than borders: `shadow-card` for cards (with `shadow-card-hover` on clickable ones), `shadow-float` for the floating menu card and header bar, `shadow-pill` for pill-shaped controls such as filters and the submit field, `shadow-menu` for menus and popovers, `shadow-dialog` for dialogs, and `shadow-raised` for a fixed menu lifted above the page.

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
