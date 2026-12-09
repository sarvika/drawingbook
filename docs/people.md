# People: avatar, avatar stack, person row

How a person is shown. Defined in `src/components/ui.tsx` (`Avatar`, `AvatarStack`, `Person`, `PersonTag`, `PersonList`), with the stack motion in `src/styles/base.css` and the tints in `src/styles/tokens.css` (`avatar-1` to `avatar-7`).

## Avatar

Initials on a soft tint in a circle, or the photo over them.

```tsx
<Avatar name="Aarav Mehta" size={28} src={photoUrl} seed={user.id} />
```

| Size | Use |
|---|---|
| 20 | Inside a line of text (`PersonTag`), in a select option |
| 24 | Dense tables and sheets |
| 28 | Rows and lists (the default) |
| 32 | Pick lists, menus |
| 40 | Headers, cards, the account menu |
| 64 | Profile |

A size that is not on the scale snaps to the nearest one.

- **Initials:** up to two letters, uppercase, semibold, about 38% of the size and never below 10px. They sit on one of seven soft tints, in the dark step of the same hue (6.4 to 8.1 to 1 contrast). A thin inner ring keeps a light tint from melting into a white card.
- **Color:** chosen from the `seed` (a user id, so a rename never changes it), or from the name when no seed is given.
- **Photo:** the initials are always underneath and the photo fades in over them in 150ms once it has loaded. A photo that fails leaves the initials. The avatar never changes size, so nothing shifts. There is no spinner and no shimmer.
- **Screen readers:** beside a visible name the avatar is hidden from them. Alone, `alone` makes it read as the person's name.
- **Status dot:** `status="online" | "away" | "offline"`. The dot is 30% of the size (at least 8px), bottom right, with a 2px ring in the surface color. It is read out with the name ("Priya Nair, Away") and never pulses.

### When to use

- Use an avatar to show who a person is beside their name, in rows, lists, headers and menus.
- Use an avatar stack (`AvatarStack`) to show the members of a team or a record in little space, such as a table cell.
- Use a [person row](#person-row) instead when the name and a second line show with the avatar, and `PersonTag` for a name inside a sentence.

### Do

- Pass `seed` (the person's id), so the color stays the same after a rename.
- Use the size for the place: 24 in dense tables, 28 in rows and lists, 40 in headers and cards.
- Set `alone` when the avatar shows without a visible name, so it is read as the name.
- Set `max` on a stack to fit its space, and `label` when the count alone does not say who the group is.

### Don't

- Don't put the only copy of a name in a tooltip or `title`.
- Don't set `alone` on an avatar beside a visible name; the name would be read twice.
- Don't show a spinner or shimmer while a photo loads; the initials show until it does.
- Don't make an avatar focusable unless it is a control.

## Avatar stack

```tsx
<AvatarStack people={members.map((p) => ({ key: p.id, name: p.name, src: p.photo, seed: p.id }))} max={4} size={28} />
```

- Overlaps by 8px, with a 2px ring in the color of the surface. A row that highlights on hover can set `--avatar-ring` to its own color.
- Shows up to `max` (default 4), then a `+N` circle.
- Hover or focus opens the stack by 6px in 200ms. Under reduced motion it stays closed.
- Everyone is named in text: the group says how many people (or `label`), each avatar is read as its name, and the `+N` says who is left. The hover text (`title` of a person, or the name) is only a bonus, so touch and screen readers lose nothing.

## Person row

`Person` is the avatar, the name (medium weight, cut with an ellipsis) and a muted second line (`sub`, such as a job title or an email). `code` adds a code after the name and a dot, in muted monospace (a staff number). `children` replaces the plain name, for a name that is a button or a link. At size 40 the name is 14px semibold; at 64 it is 20px.

```tsx
<Person name="Imran Shaikh" code="E-0142" sub="Account manager" size={28} />
```

| Kind | How |
|---|---|
| In a table | The name is the link. The row is highlighted on hover; the avatar is decoration |
| A pick list | The whole row is the option, 44px high, with a check at the end. Selected is soft accent with the check, never color alone |
| A list row with a figure | One link covers the row (stretched link). Buttons inside are raised above it. The figure uses tabular digits |

`PersonTag` names a person inside a sentence, a change note or a list: a 20px avatar and the name on the line of text. `PersonList` shows several people as tags that wrap onto more lines, or `empty` ("—") when there is nobody.

### When to use

- Use `Person` for a person in a table cell, a list row, a pick list or a header: the avatar, the name and an optional second line.
- Use `PersonTag` instead for a name inside a sentence or a change note, and `PersonList` for several people that wrap.
- Use an [avatar stack](#avatar-stack) instead when the group matters more than each name.

### Do

- Put a job title or an email in `sub`, and a staff number in `code`.
- In a table, make the name the link by passing it as `children`.
- In a pick list, make the whole row the option, 44px high, with a check when selected.
- Use tabular digits for a figure at the end of a list row.

### Don't

- Don't show a selected option by color alone; add the check.
- Don't make the avatar a second link beside the name.
- Don't put buttons in a row with a stretched link without raising them above it.
- Don't animate rows entering or leaving the list on sort, filter or pagination.

## Motion

All motion stops under reduced motion (the photo fade stays, it is a fade of opacity only).

| What | Motion |
|---|---|
| Photo | Fades in over the initials, 150ms |
| Stack | Opens 6px on hover or focus, 200ms ease-in-out |
| Row hover | The shared highlight glides to the row, nothing else moves |
| Account menu | Opens in 160ms, closes in about 110ms, Escape returns focus |

Never animated: rows entering or leaving a list on sort, filter or pagination, an avatar on hover, a status dot pulsing, a loading shimmer on a lone avatar.

## Loading

A person row that is loading is a gray circle and two lines at the same height as the real row (`SkeletonShape variant="list"`), shown after a short wait. It belongs to the States family.

## Accessibility

- Initials pass 4.5:1 on their tint.
- A status is always words as well as color.
- A tooltip is never the only way to get a name. Tooltips belong on avatars you can focus.
- Targets in a pick list are 44px high. An avatar that is not a control has no target.

## Why this design

- A soft tint with the dark step of its hue is calm beside the quiet badges and the tinted page, and the text holds its contrast.
- The initials under the photo follow Radix's avatar: the fallback shows while loading and on error. Holding them under the photo also avoids a blank circle.
- The stack follows Primer's AvatarStack (open on hover and focus, 200ms) and shadcn/ui's (a 2px ring in the surface color).
- No pulsing status dot: nothing found supports it, and a loop longer than 5 seconds needs a way to pause it (WCAG 2.2.2).

## Sources

- Radix Primitives avatar (loading states): https://www.radix-ui.com/primitives/docs/components/avatar
- Radix Themes avatar (measured sizes and fallback): https://www.radix-ui.com/themes/docs/components/avatar
- shadcn/ui avatar: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/avatar.tsx
- Primer avatar stack: https://raw.githubusercontent.com/primer/react/main/packages/react/src/AvatarStack/AvatarStack.module.css
- Primer avatar (alt text): https://raw.githubusercontent.com/primer/react/main/packages/react/src/Avatar/Avatar.tsx
- Atlassian avatar group: https://atlassian.design/components/avatar-group/examples
- Decorative images (W3C): https://www.w3.org/WAI/tutorials/images/decorative/
- Pause, stop, hide (WCAG 2.2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- Use of color (WCAG 1.4.1): https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
