# Grid

`Grid` and `Column` place the parts of a page on shared column lines, so a page is laid out without writing CSS. `Stack` lines up the parts inside a card, a form or a toolbar. `Surface` is a box with a fill, a corner and a shadow, laid out like a stack. `AspectRatio` keeps a box at a fixed shape. The grid follows the 2x Grid of IBM's Carbon design system, adapted to pages that sit beside a side menu.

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

For a row of equal parts, such as stat cards or empty states side by side, give the grid a `span` instead of wrapping each part in a `Column`. Each child that is not a `Column` is placed in one of that span:

```tsx
<Grid span={{ md: 4, lg: 3 }}>
  <Stat label="Revenue" value="$48.2k" />
  <Stat label="Orders" value="1,204" />
  <Stat label="Customer score" value="92%" />
  <Stat label="Open tasks" value="37" />
</Grid>
```

One per row at `sm`, two at `md` and four at `lg`.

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
| `gap` | `0`, `0.5`, `1`, `1.5`, `2`, `3`, `4`, `5`, `6`, `8`: steps of 4px | `3` (12px) in a column, `2` (8px) in a row |
| `align` | `start`, `center`, `end`, `baseline`, `stretch`: placement across the stack | `stretch` in a column, `center` in a row |
| `justify` | `start`, `center`, `end`, `between`: placement along the stack | `start` |
| `wrap` | Moves the children of a row to the next line when they do not fit | off |
| `divider` | A `line` rule between the children, in the middle of the gap | off |
| `grow` | Takes the free space of the row or column around it, and lets its content shrink, truncate and scroll | off |
| `padding` | Space inside the edge, on the scale of `gap` | none |
| `paddingX`, `paddingY` | Space at the sides, or at the top and bottom, in place of `padding` there | none |
| `width` | A fixed width: a number of pixels or a CSS length. It never grows past the space it is in | none |
| `maxWidth` | The widest it gets: `xs` 320, `sm` 384, `md` 448, `lg` 512, `xl` 576, `2xl` 672, `3xl` 768px, or a length | none |
| `height`, `minHeight` | A fixed or least height, for a frame whose content fills it | none |
| `scroll` | Scrolls the content up and down when it is taller than the stack | off |

A row centers its children by default, so a small and a medium button, an icon and its text, or a badge and a title line up on their middles. Like `Grid`, `Stack` takes no `className` or `style`; `as` renders another element, such as `ul` or `section`, and other HTML attributes are passed on. In a `ul` or `ol` the rules are hidden list items, so the list holds only items.

```tsx
<Stack maxWidth="lg">
  <Card>
    <Stack gap={4}>
      <Stack direction="row" justify="between">
        <Stack direction="row">
          <Icon icon={Package} tone="subtle" />
          <Heading level={2}>Order 1042</Heading>
          <Badge tone="green" icon={Check}>Paid</Badge>
        </Stack>
        <IconButton label="Delete order" icon={Trash2} />
      </Stack>
      <Stack direction="row" gap={3} divider>
        <Text>12 items</Text>
        <Text tabular>$1,240.00</Text>
      </Stack>
      <Stack direction="row">
        <Button icon={Download}>Invoice</Button>
        <Button variant="primary">Ship order</Button>
      </Stack>
    </Stack>
  </Card>
</Stack>
```

`maxWidth` keeps a form or a card at a readable width on a wide page. A part with no width of its own, such as a `Card` or a `Field`, takes the width of the stack around it.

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

## Surface

`Surface` is a box with a fill, a corner and a shadow from the tokens. It lays out its children like a `Stack` and takes the same props, with no gap and its children stretched across it by default (in a row too), so its sections meet and fill it. Use it for a frame whose content fills its height, such as a conversation, a feed or a list with a details pane; for a menu or a popover drawn in place; and for a tinted area.

| Prop | Values | Default |
|---|---|---|
| `tone` | `surface`, `panel`, `canvas`, `tonal`, `sunken`, `accent`, `ok`, `warn`, `bad`. Tinted tones also set the text color | `surface` |
| `elevation` | `none`, `card`, `menu`, `dialog` | `card` |
| `radius` | `none`, `chip`, `item`, `control`, `float` | `float` |
| `outline` | A `line` edge (a tinted one on tinted tones), for a flat surface inside a card | off |
| `clip` | Clips the content to the corners | on |
| `resizable` | A handle between each two sections that drags to resize them | off |
| `defaultSizes` | With `resizable`, the starting shares of the sections, in any unit: `[30, 70]` or `[1, 2]` | equal |
| `minSize` | With `resizable`, the least size of a section in pixels | `64` |
| `onResize` | With `resizable`, called with the shares in percent when a drag ends and on each key press | none |

```tsx
<Surface direction="row" height="36rem" divider>
  <Surface as="nav" aria-label="Conversations" tone="panel" elevation="none" radius="none" width={240} padding={2} gap={2}>
    <Button icon={Plus}>New conversation</Button>
    <Stack as="ul" gap={0.5} scroll>…</Stack>
  </Surface>
  <AgentChat agent={agent} grow />
</Surface>
```

A part that fills a frame takes `grow`: `Stack`, `AgentChat` and `FollowScroll` do.

### Resizable sections

With `resizable`, the rules between the sections become handles. Dragging a handle moves the space between the two sections beside it; the others keep their size. A row resizes side to side and a column top to bottom, so a surface inside a section of another resizes the other way.

```tsx
<Surface direction="row" height="36rem" resizable defaultSizes={[25, 75]}>
  <Surface as="nav" aria-label="Views" tone="panel" elevation="none" radius="none" padding={2}>…</Surface>
  <Surface elevation="none" radius="none" resizable defaultSizes={[2, 1]}>
    <Stack padding={5}>…</Stack>
    <Stack padding={5}>…</Stack>
  </Surface>
</Surface>
```

- Each section sits in a box that takes its share and fills it, so its own `width` or `height` does not apply. A section that holds more than it shows scrolls with `scroll`.
- A section does not get smaller than `minSize`.
- A handle is a `separator` that takes the focus. The arrow keys move it 16px, 80px with Shift; Home and End move it to either end. A double click returns the sections to `defaultSizes`.
- A grip in the middle of the rule marks it as a handle, so a resizable frame reads apart from one with `divider`. The grip and a bar along the rule turn to the accent while the handle is hovered, focused or dragged. The hit area is 9px wide, around a 1px rule.
- To keep the sizes between visits, store what `onResize` gives and pass it back as `defaultSizes`.

### When to use

- Use a surface for a frame of a fixed height and for an area set apart by a tint.
- Use a [`Card`](containers.md#card) instead for a titled panel with a header, actions, a footer or loading states.
- Use a [`Notice`](status.md) instead for a message with a tone.

### Do

- Give a frame a `height` and the part that fills it `grow`, so its content scrolls inside it.
- Use `divider` between the sections of a frame, such as a side list and its pane.
- Use `resizable` when the content of the sections varies in width or height, such as a list beside a document or an editor above its output.
- Use the `panel` tone for a side column inside a white frame.

### Don't

- Don't nest raised surfaces; a surface inside a card is flat (`elevation="none"`) with an `outline`.
- Don't use a tint as the only sign of a state; add text or an icon.
- Don't make a column resizable without a `height` or `grow`; a column that grows with its content has no fixed space to share.

## Why this design

- **Columns follow the grid's area, not the screen.** The content of a page is narrower than the screen by the side menu and any open pane. A container query on the grid's area makes the grid react to the width it really has, with no rules for the menu or panes.
- **12 columns, not 16.** Carbon uses 16, which halves cleanly. Work pages also need thirds and quarters (three stat cards, four tiles) and the 5 and 7 split of a dashboard; 12 has all of these.
- **One gutter for all spacing.** Spacing chosen per page drifts between pages and apps. With the gutter as the only gap, every page made with the grid is spaced alike.
- **Spans per size, with a short form.** A bare number covers the common case: side by side on a wide area, stacked below it. The object form is there when the middle size needs its own layout.
- **A stack for the inside of a part.** The grid spaces a page; inside a card the spacing is smaller and the parts are not on column lines. A stack with gaps from the spacing scale keeps those spaces alike across cards without a CSS class per screen.
- **Layout through props, not classes.** Every gap, padding, width, fill, corner and shadow a layout part takes is a step of a scale or a token. An app laid out with them needs no CSS of its own, and its screens stay on the same scales as the library's parts.
- **Nested grids count in their column.** A field that spans 4 of a 7-column card lines up with the page's column lines. A fresh 12-column grid inside would not.

## Sources

- IBM Carbon Design System, 2x Grid: https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview
