# Drag and drop

How people rearrange things by dragging them: reorder the items of a list, move items between the groups of a board, and move and resize the tiles of a grid layout. Defined in `src/lib/sortable.ts` (`useSortable`, `applyMove`, `moveItem`, `SORTABLE_ITEM`, `SORTABLE_GROUP`), `src/lib/tileGrid.ts` (`useTileGrid`, `placeTile`, `compactTiles`, `tileOrder`, `TILE`, `TILE_PLACEHOLDER`) and `src/components/DragHandle.tsx` (`DragHandle`, `ResizeHandle`).

Dragging is built on pointer events, so mouse, pen and touch work the same way. Every drag has a keyboard equivalent, and every move a person can make by dragging they can also make without it. Files dropped from the device are a separate case, handled by `FileInput` ([controls.md](controls.md)).

## Usage

The hooks hold only the drag in progress. The app keeps the order or the layout in its own state, applies the change when an item is dropped, and saves it.

```tsx
const [groups, setGroups] = useState({ todo: ['t1', 't2'], doing: ['t3'], done: [] })
const sortable = useSortable({
  groups,
  name: (id) => tasks[id].title,
  groupName: (g) => columnTitles[g],
  onMove: (move) => setGroups((g) => applyMove(g, move)),
})
```

### When to use

- Use a sortable list when the order of the items is the person's own choice and it means something: the steps of a checklist, the priority of a backlog, the order of menu items.
- Use a board when items move between a few states or owners and people want to see all of them at once: tasks by stage, records by team.
- Use a tile grid for a layout a person arranges for themselves, such as their own dashboard.
- Use sorting instead (`SortGroup`, [controls.md](controls.md)) when the order follows from the data, such as by date or amount.
- Use a select or a menu instead when an item moves to one of many places, or to a place that is not on screen.

### Do

- Start every drag from a handle (`DragHandle`), so the rest of the item still selects text, opens links and scrolls by touch.
- Give every item and group a name (`name`, `groupName`), so each step is read out in words.
- Offer the same moves without dragging: a menu on each item with Move up, Move down and Move to a group (`moveTo`).
- Save the new order as soon as it is dropped, and show a toast with Undo when the move changes something other people see.
- Refuse a place with `canMove` rather than reverting the drop afterwards.

### Don't

- Don't make the whole item draggable; a press on it should still open it.
- Don't use drag and drop as the only way to change an order or a state.
- Don't reorder a list that the person has sorted or filtered; turn the handles off, or clear the sort first, so a drop never lands somewhere the person cannot see.
- Don't let an item drop somewhere it is not allowed and then jump back.
- Don't drag between lists in different dialogs or panels; move between places that are on screen together.

## Anatomy

```
┌───────────────────────────────┐
│ ⋮⋮  Order 1042      $2,400    │  ← item, with its handle on the leading edge
├───────────────────────────────┤
│ ⋮⋮  Order 1043      $1,180    │
╞═══════════════════════════════╡  ← drop line: where the item will land
│ ⋮⋮  Order 1044        $860    │
└───────────────────────────────┘
      ┌───────────────────────────────┐
      │ ⋮⋮  Order 1041      $3,020    │  ← the dragged item, raised, following the pointer
      └───────────────────────────────┘
```

| Part | What it is |
|---|---|
| Handle | `DragHandle`: a 28px button (24px with `size="sm"`) with a six-dot grip in `faint`, `ink-2` on hover. It sets `touch-action: none` on itself only |
| Item | `SortableItem`: a white raised row with the handle, the content and its actions. A custom item is any element with `itemProps(id)` and the `SORTABLE_ITEM` classes |
| Drop line | A 2px accent line in the gap before or after an item, across its full width (or full height in a horizontal list) |
| Dragged item | The item itself, moved with `transform` and raised with `shadow-raised`; its space in the list stays empty until it is dropped |
| Group | `SortableList` with `group`, in a `BoardColumn`. A custom group is a container with `groupProps(group)` and the `SORTABLE_GROUP` classes; empty, it shows a dashed accent edge when the item would drop into it |
| Tile | `TileCard`: a white raised card with its title and move handle along the top and the content at the bottom, in `Tiles` |
| Tile placeholder | A dashed accent rectangle (`TILE_PLACEHOLDER`) in the cells where a dragged tile will land; `Tiles` draws it |
| Resize handle | `ResizeHandle`: a 24px button in the tile's lower right corner, two diagonal lines |

## Lists

`useSortable({ items, onMove, name })` reorders a single list. `onMove` receives `{ id, from, to }`; apply it with `moveItem(list, move.from.index, move.to.index)`. `SortableList` and `SortableItem` take the hook's result and draw the list:

```tsx
const s = useSortable({ items: ids, name: (id) => byId[id].name, onMove: (m) => setIds((l) => moveItem(l, m.from.index, m.to.index)) })

<SortableList sortable={s} as="ol" label="Release steps">
  {ids.map((id) => (
    <SortableItem key={id} sortable={s} id={id} actions={<MenuButton iconOnly icon={Ellipsis} variant="ghost" size="sm" label={`Move ${byId[id].name}`} items={moves(id)} />}>
      {byId[id].name}
    </SortableItem>
  ))}
</SortableList>
```

- `SortableItem` is a 44px row; `size="sm"` is a card whose text wraps, for a board column. Give it `actions` with "Move up" and "Move down" (or "Move to …") for people who do not drag.
- For an item of another shape, put `listProps()` on the list, `itemProps(id)` and the `SORTABLE_ITEM` classes on each item, and `handleProps(id)` on a `DragHandle`.

- `orientation="horizontal"` is for a single row, such as tabs or chips. Rows that wrap are not supported.
- The target index counts the list without the moving item, so `to.index` is the item's index after the move.
- The line is placed by the midpoints of the other items: past the middle of an item, the line moves after it.

## Boards

A board is a list of groups. Pass `groups` (an object of group ids to item ids, in display order) and `groupName`. Each group is a `SortableList` with `group` in a `BoardColumn`; `empty` is its text while it has no items. `applyMove(groups, move)` returns the new groups.

```tsx
<Grid span={4}>
  {Object.entries(groups).map(([g, ids]) => (
    <BoardColumn key={g} title={`${names[g]} · ${ids.length}`} label={names[g]}>
      <SortableList sortable={s} group={g} empty="No tasks">
        {ids.map((id) => <SortableItem key={id} sortable={s} id={id} size="sm">{tasks[id]}</SortableItem>)}
      </SortableList>
    </BoardColumn>
  ))}
</Grid>
```

- While dragging, the item drops into the group nearest the pointer, so a drop in the space between two columns still lands.
- `canMove(move)` refuses a place: a full group, a state an item cannot go to from its current one. A refused place shows no line, the drop does nothing, and the arrow keys skip it.
- An empty group shows a dashed accent edge when the item would drop into it, and an empty message ("No tasks") so it keeps a height to drop on.
- Groups sit side by side across the items' direction: columns of vertical lists, or rows of horizontal ones.

## Tile grid

`useTileGrid({ tiles, columns, rowHeight, gap, onChange, name })` lays tiles out on a grid and lets people move and resize them in whole cells. Each tile has `x`, `y` (column and row from 0), `w` and `h` (in cells), and optional `minW`, `minH`, `maxW` and `maxH`.

```tsx
const grid = useTileGrid({ tiles, columns: 4, rowHeight: 120, onChange: setTiles, name: (id) => titles[id] })

<Tiles grid={grid}>
  {tiles.map((t) => (
    <TileCard key={t.id} grid={grid} id={t.id} title={titles[t.id]}>
      <Figure value={values[t.id]} />
    </TileCard>
  ))}
</Tiles>
```

`fixed` on a `TileCard` leaves out its resize corner. For a tile of another shape, spread `tileProps(id)` on it with the `TILE` classes, and put the handles in it.

- Moving: the tile follows the pointer; the placeholder shows the cells it will take; the other tiles move to make room.
- Resizing: the tile snaps to whole cells as the corner moves, within its limits and the grid's width.
- Layout rules (`placeTile`): tiles whose middle is above the moved tile's new top stay above it; the others go below it. Then every tile rises until it meets another, so the layout has no gaps. Tiles never overlap.
- On a narrow screen, show the tiles in one column in reading order (`tileOrder`) and leave out the handles. Arranging is for screens where the grid has its full width.
- `compactTiles` closes the gaps of a saved layout, such as one saved for a wider grid.

## States

| State | Item or tile | Handle | Elsewhere |
|---|---|---|---|
| Rest | As drawn | Grip in `faint`, cursor `grab` | |
| Hover on the handle | | `ink/5` background, grip in `ink-2` | |
| Pressed, under 4px of movement | | | Nothing yet; a press that does not move is not a drag |
| Dragging | Follows the pointer, `shadow-raised`, above the others (`data-dragging`) | Cursor `grabbing` on the whole page | Drop line, or the dashed group edge, or the tile placeholder |
| Over a refused place | Follows the pointer | | No drop line |
| Picked up from the keyboard | Stays in place with a 2px accent outline (`data-lifted`) | Keeps the focus | Drop line at the target |
| Dropped | Slides into its new place | Keeps or regains the focus | Line and outline gone |

## Pointer

- A drag starts from the handle once the pointer has moved 4px (`DRAG_THRESHOLD`). A press without movement does nothing, so a mis-tap never moves an item.
- The handle turns off touch scrolling on itself only (`touch-action: none`). The list still scrolls by touch anywhere else.
- Near the edge of the list's scrolling area or the window (48px, `SCROLL_EDGE`), the area scrolls, faster the closer the pointer is to the edge. The dragged item stays under the pointer while it scrolls.
- Releasing drops the item where the line is. Escape, or a cancel from the device (a touch interrupted by the system), puts it back.
- Text selection is off during a drag.

## Keyboard

| Key | On a list or board handle | On a tile's move handle | On a tile's resize handle |
|---|---|---|---|
| Space, Enter | Pick up; when picked up, drop | Pick up; when picked up, drop | |
| ↑ ↓ | Move the line one place (vertical list) | Move one row; skips rows where the layout would not change | One row shorter or taller, at once |
| ← → | Move to the previous or next group (vertical list) | Move one column | One column narrower or wider, at once |
| Home, End | First or last place in the group | | |
| Escape | Put back | Put back | |
| Tab, or the focus leaving | Put back | Put back | |

In a horizontal list, ← → move along the list and ↑ ↓ between groups. While an item is picked up, its keys are taken before any page or app-wide key, so Escape puts the item back instead of clearing the filters. After a drop, the focus stays on the item's handle, also when the item moved to another group.

## Motion

- The dragged item follows the pointer with no delay or easing.
- Items in a list or board do not slide out of the way during a drag; the line shows the result instead.
- On a drop, the item slides from where it was released into its new place, and the items it passed slide to theirs (200 ms, ease-out). It stays above the others while it slides. A put-back item slides back to where it started.
- A keyboard drop and a move from the menu (`moveTo`) slide the same way, from the old place to the new one.
- In a tile grid, the other tiles slide to make room while a tile is dragged, resized or moved from the keyboard, and slide back when it is put back.
- The movement uses `transform` only (`useFlip` in `src/lib/flip.ts`): the hooks record where each element is before the change and animate it from there after the render. An element already sliding starts again from where it is on screen.
- Under `prefers-reduced-motion`, everything takes its new place at once.

## Accessibility

- Each handle is a button named "Move" and the item's name ("Move Order 1042"), with the description "Press Space to pick up, then use the arrow keys." A resize handle is named "Resize" and the tile's name.
- Each step is announced through `announce` ([status.md](status.md)), so `LiveAnnouncer` must be mounted:
  - Picking up: "Picked up Order 1042. Position 2 of 5 in To do. Use the arrow keys to move it, left and right to another group, Space to drop it, Escape to cancel."
  - Each move: "Position 3 of 5 in Doing." On a grid: "column 2, row 1".
  - Dropping: "Moved Order 1042. Position 3 of 5 in Doing." On a grid: "Revenue: column 2, row 1."
  - Putting back: "Order 1042 put back. Position 2 of 5 in To do."
  - Resizing: "Revenue: 3 columns wide, 2 rows tall."
- The group's name is said only on a board with more than one group.
- A menu of moves on each item (`moveTo`) meets WCAG 2.5.7 (Dragging movements): every move can be made with single clicks.
- The handle's 28px target meets WCAG 2.5.8 (Target size, minimum). Use `size="sm"` only in rows where the handle has 24px of space with nothing else in it.
- The drop line, the outline and the placeholder use the accent color against the surface; the lifted item has an outline, not only a shadow.

## Known gaps

- `DataTable` column reorder (`reorderable`) still uses the browser's drag events, which do not work by touch; its Columns menu is the keyboard and touch way to reorder columns.
- Items in a list or board do not slide aside during a drag.
- Lists that wrap onto several lines, nested lists (trees) and dragging several selected items at once are not supported.

## Why this design

- **Pointer events, not the browser's drag events.** The browser's drag and drop does not work by touch, draws its own preview image that cannot be styled, and has no way to scroll a list while dragging. Pointer events give one path for mouse, pen and touch, and keep the hooks free of a dependency.
- **A handle, not the whole item.** A handle leaves clicks, text selection and touch scrolling on the item alone, and gives the keyboard a single button to focus. Notion and GitHub Projects put a grip on the item's leading edge.
- **A drop line, not sliding items.** A line shows the result without moving everything else under the pointer, which keeps the target still while the person aims. It is the same line `DataTable` shows for column reorder.
- **Pick up, move, drop from the keyboard.** This is the keyboard model of react-beautiful-dnd and dnd-kit: it reuses keys people know, and the announcements say where the item is in words. The menu of moves covers people who cannot or do not want to drag, as Atlassian's guidelines recommend.
- **Slide on the drop, not during the drag.** Once the drop is made, the slide shows where the item went and what moved because of it, so the person does not have to find it again. Tiles slide during the drag because the placeholder already moves them.
- **Tiles rise to close gaps.** A layout with no gaps has one correct result for every move, so the placeholder always matches what the drop gives, and a saved layout looks the same at every width of the grid.

## Sources

- [Dragging movements (WCAG 2.5.7)](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- [Target size, minimum (WCAG 2.5.8)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [Pointer events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)
- [touch-action (MDN)](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action)
- [Pragmatic drag and drop: design guidelines (Atlassian)](https://atlassian.design/components/pragmatic-drag-and-drop/design-guidelines)
- [Accessibility (dnd-kit)](https://docs.dndkit.com/guides/accessibility)
- [ARIA live regions (MDN)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/ARIA_Live_Regions)
