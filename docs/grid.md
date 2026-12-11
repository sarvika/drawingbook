# Grid

`Grid` and `Column` place the parts of a page on shared column lines, so a page is laid out without writing CSS. `Stack` lines up the parts inside a card, a form or a toolbar. `AspectRatio` keeps a box at a fixed shape. The grid follows the 2x Grid of IBM's Carbon design system, adapted to pages that sit beside a side menu.

## Grid

A `Grid` has 4, 8 or 12 columns. The count follows the width of the grid's own area, not the screen, so the grid adapts the same way whether the side menu is open, folded or a details pane takes part of the page.

| Size | Width of the grid's area | Columns |
|---|---|---|
| `sm` | below 560px | 4 |
| `md` | 560px to 859px | 8 |
| `lg` | 860px and wider | 12 |

Each child is a `Column`. Its `span` says how many columns it takes:

| `span` | Meaning |
|---|---|
| left out, or `'full'` | Every column, at every size |
| `5` | 5 of 12 at `lg`; full width at `sm` and `md` |
| `{ md: 4, lg: 5 }` | 4 of 8 at `md`, 5 of 12 at `lg`. A size left out takes the next smaller one; `sm` defaults to full |

`offset` skips columns before a column, as a number or per size. `hide` leaves a column out at the sizes given (`hide="sm"`, `hide={['sm', 'md']}`). Spans and offsets that do not fit are cut to the grid.

```tsx
<Grid>
  <Column><Greeting /></Column>
  <Column span={{ md: 4, lg: 5 }}>
    <Card title="Teams">…</Card>
    <Card title="Revenue by region">…</Card>
  </Column>
  <Column span={{ md: 4, lg: 7 }}>
    <Card title="Orders this week">…</Card>
  </Column>
</Grid>
```

The children of a column stack one gutter apart and fill its width. Columns keep their own height (`align="start"`), so a short card next to a tall one is not stretched; `align="stretch"` makes the columns of a row equally tall.

Columns and rows are one gutter apart, and the gutter is the only spacing the grid sets. `Grid` and `Column` take no `className` or `style`; `as` renders another element, such as `section` or `aside`, and other HTML attributes such as `id` and `aria-label` are passed on.

### When to use

- Use a grid for the layout of a page's content: a dashboard, a record page, a form beside a summary, a set of cards.
- Use a grid inside a column to place a form's fields or a card's figures on the page's column lines.
- Use a [Stack](#stack) instead for the inside of one card or toolbar, and `StatCells`, `SummaryBar` or a component's own layout where one exists.

### Do

- Write columns in the order a person should read them on a narrow screen. Wider sizes only place them side by side.
- Put one column per side of a split and stack the cards inside it, so each side flows at its own height.
- Use spans that add up to the grid's width in a row: 12 at `lg`, 8 at `md`.
- Turn on `showColumns` while building a page to see the column lines.

### Don't

- Don't put the app shell, a side panel or a dialog in a grid; they frame the page or float over it.
- Don't reorder columns at wider sizes; keyboard and screen reader order would no longer match what is shown.
- Don't add margins or gaps around columns; the gutter is the spacing.

## Modes

The mode sets the gutter. A page usually needs one mode; a nested grid can use another.

| Mode | Gutter | Use for |
|---|---|---|
| `narrow` (default) | 16px | Cards on a page, dashboards |
| `wide` | 32px | Forms and text: labeled fields need room between them |
| `condensed` | 1px line | Tiles that read as one surface: a set of figures, an overview |

A condensed grid draws one rounded, raised surface. Each child of a column becomes a tile with 16px padding, divided from the next by a 1px `line`. Put plain content in condensed tiles, not cards. Tiles in a row are equally tall.

## Nesting

A `Grid` inside a `Column` has as many columns as that column spans: inside a column of 7, a nested grid has 7 columns at `lg`, and its spans count out of 7. The nested grid uses the size of the outer grid's area, so both change columns at the same width.

When the nested grid sits directly in the column and uses the same mode, its column lines are the outer grid's lines. Inside a card the lines move in by the card's padding, and in another mode the gutters differ; the column counts still match.

```tsx
<Grid>
  <Column span={{ md: 8, lg: 7 }}>
    <Grid>
      <Column span={{ md: 4, lg: 4 }}><Field label="Name"><Input /></Field></Column>
      <Column span={{ md: 4, lg: 3 }}><Field label="Code"><Input /></Field></Column>
      <Column><Field label="Notes"><Textarea /></Field></Column>
    </Grid>
  </Column>
  <Column span={{ md: 8, lg: 5 }}>
    <Card title="Summary">…</Card>
  </Column>
</Grid>
```

## Aspect ratio

`AspectRatio` keeps a box at `1:1`, `2:1`, `3:2`, `4:3`, `16:9` (default) or `2:3` as its width changes. Its child fills it. Use it for charts, images and video in a column, so the page does not shift when they load.

```tsx
<Column span={6}>
  <AspectRatio ratio="16:9"><RevenueChart /></AspectRatio>
</Column>
```

## Stack

`Stack` places its children in a column (the default) or a row, a fixed gap apart. It is for the inside of a part: the rows of a card, a title next to its badge, a set of buttons, a line of facts. The page around them is a `Grid`.

| Prop | Values | Default |
|---|---|---|
| `direction` | `column`, `row` | `column` |
| `gap` | `0`, `1`, `1.5`, `2`, `3`, `4`, `5`, `6`, `8`: steps of 4px | `3` (12px) in a column, `2` (8px) in a row |
| `align` | `start`, `center`, `end`, `baseline`, `stretch`: placement across the stack | `stretch` in a column, `center` in a row |
| `justify` | `start`, `center`, `end`, `between`: placement along the stack | `start` |
| `wrap` | Moves the children of a row to the next line when they do not fit | off |
| `divider` | A `line` rule between the children, in the middle of the gap | off |
| `grow` | Takes the free space of the row around it, and lets its text shrink and truncate | off |

A row centers its children by default, so a small and a medium button, an icon and its text, or a badge and a title line up on their middles. Like `Grid`, `Stack` takes no `className` or `style`; `as` renders another element, such as `ul` or `section`, and other HTML attributes are passed on. In a `ul` or `ol` the rules are hidden list items, so the list holds only items.

```tsx
<Card>
  <Stack gap={4}>
    <Stack direction="row" justify="between">
      <Stack direction="row">
        <Package className="size-4 text-subtle" aria-hidden />
        <h2 className="text-base font-semibold">Order 1042</h2>
        <Badge tone="green" icon={Check}>Paid</Badge>
      </Stack>
      <IconButton label="Delete order"><Trash2 className="size-4" /></IconButton>
    </Stack>
    <Stack direction="row" gap={3} divider>
      <span>12 items</span>
      <span>$1,240.00</span>
    </Stack>
    <Stack direction="row">
      <Button><Download className="size-4" aria-hidden />Invoice</Button>
      <Button variant="primary">Ship order</Button>
    </Stack>
  </Stack>
</Card>
```

For rules that run from edge to edge of a card, between its sections, use `Card`'s `divided` instead (see [containers.md](containers.md#card)). A `Stack` with `divider` draws its rules inside the card's padding.

### When to use

- Use a stack for the rows of a card, the fields of a short form and the buttons of a toolbar.
- Use a row with `justify="between"` for a title on the left and its actions on the right.
- Use `divider` for a list of short items that need a line between them, such as facts on one line or rows in a menu card.
- Use a `Grid` instead to place cards and columns on a page.

### Do

- Nest stacks: a column of rows, each row a stack of its own.
- Keep one gap per kind of space: 8px between buttons, 12px between rows of a card, 16px or 24px between groups.
- Give the buttons of one row the same `size`, so their heights match.
- Use `wrap` on a row of chips or buttons that may be wider than its area.

### Don't

- Don't add margins to the children of a stack; the gap is the spacing.
- Don't use `divider` with `wrap`; the rules no longer sit between neighbors once the row wraps.
- Don't use a stack for the columns of a page; they would not line up with the page's column lines.
- Don't write `flex` and `gap` classes for a row that a stack can draw.

## Why this design

- **Columns follow the grid's area, not the screen.** The content of a page is narrower than the screen by the side menu and any open pane. A container query on the grid's area makes the grid react to the width it really has, with no rules for the menu or panes.
- **12 columns, not 16.** Carbon uses 16, which halves cleanly. Work pages also need thirds and quarters (three stat cards, four tiles) and the 5 and 7 split of a dashboard; 12 has all of these.
- **One gutter for all spacing.** Spacing chosen per page drifts between pages and apps. With the gutter as the only gap, every page made with the grid is spaced alike.
- **Spans per size, with a short form.** A bare number covers the common case: side by side on a wide area, stacked below it. The object form is there when the middle size needs its own layout.
- **A stack for the inside of a part.** The grid spaces a page; inside a card the spacing is smaller and the parts are not on column lines. A stack with gaps from the spacing scale keeps those spaces alike across cards without a CSS class per screen.
- **Nested grids count in their column.** A field that spans 4 of a 7-column card lines up with the page's column lines. A fresh 12-column grid inside would not.

## Sources

- IBM Carbon Design System, 2x Grid: https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview
