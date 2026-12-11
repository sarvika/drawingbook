# Details: field list, link list, disclosure, copy button, code block, list button

The facts of a record and the parts around them. Defined in `src/components/Details.tsx` (`FieldList`, `LinkList`, `Disclosure`, `CopyButton`, `ListButton`) and `src/components/CodeBlock.tsx` (`CodeBlock`).

## Field list

The facts of one record as label and value pairs.

```tsx
<Card title="Order 1042" actions={<Badge tone="green">Paid</Badge>}>
  <FieldList items={[
    { label: 'Customer', value: 'Northwind' },
    { label: 'Total', value: '$1,240.00' },
    { label: 'Notes', value: order.notes, wide: true },
  ]} />
</Card>
```

- A description list (`dl`). Each label is 12px `subtle` above its value (14px `ink`, tabular digits), so a long value wraps without a fixed label column.
- `columns` 1, 2 (default) or 3; on a narrow screen they become one. `wide` gives an item the whole row.
- An empty value shows a dash.

Inside a `Card` it makes a record card; in a `SidePanel`, the details of the chosen row.

### When to use

- Use a field list for the facts of one record: in a record card, or in a side panel for the chosen row.
- Use a table instead to compare the same facts across many records.
- Use a form instead when the values can be edited in place.

### Do

- Keep labels short nouns ("Customer", "Total") and let the value carry the detail.
- Mark long values, such as notes or an address, as `wide`, so they get the whole row.
- Use `columns={1}` in a narrow container such as a side panel.
- Pass formatted values (`$1,240.00`, `4 Nov 2026`), not raw data.

### Don't

- Don't fill an empty value with "N/A" or "None"; the list shows a dash.
- Don't put actions on single fields in the list; put them in the card or panel `actions`.
- Don't repeat the card title as a field, such as the order number in a card titled "Order 1042".

## Link list

Links with where each one goes: related records, attachments, references, the sources of a summary.

```tsx
<LinkList numbered label="Sources" items={sources.map((s) => ({ title: s.title, href: s.url, snippet: s.excerpt }))} />
```

- Each row has the title (the link), then the host (`example.com`) or the path, then `meta` and an optional two-line `snippet`.
- An address that starts with `/` goes through the app's router; others open in a new tab.
- `numbered` puts a small number before each row, for sources cited by number in the text above ([1], [2]).

### When to use

- Use a link list for links that each need context: related records, attachments, references, the sources of a summary.
- Use `numbered` when the text above cites the links by number ([1], [2]).
- Use a `TextLink` instead for one link inside a sentence, and an `ArrowLink` for one link on its own line.

### Do

- Give the list a `label` ("Sources", "Attachments") so screen readers name it.
- Use `meta` for a short fact about each link, such as a size or a date.
- Use `snippet` for an excerpt that says what the page holds; it is cut at two lines.
- Use addresses that start with `/` for pages of the app, so they go through the router.

### Don't

- Don't use full addresses as titles; the host is already shown under each title.
- Don't number a list that the text above does not cite by number.
- Don't use a link list for actions; use buttons or a menu button.

## Disclosure

Content behind a toggle: advanced settings, the raw data of a record, the working behind an answer.

```tsx
<Disclosure label="Raw data" meta="12 fields"><pre>{json}</pre></Disclosure>
```

A quiet button (an optional `icon`, the `label`, `meta`, and a chevron that turns when open), then the content, which slides open under it (`Collapse`). `open` and `onOpenChange` keep the state outside; `defaultOpen` starts it open.

### When to use

- Use a disclosure for content most people do not need: advanced settings, the raw data of a record, the working behind an answer.
- Use folding groups ([containers.md](containers.md)) instead for the groups of a long list or table.
- Use a dialog or a side panel instead when the content is a task of its own.

### Do

- Write the `label` as the name of what is hidden ("Raw data", "Advanced settings").
- Use `meta` to say how much is inside ("12 fields").
- Use `defaultOpen` when the content is usually needed but can be put away.
- Use `open` and `onOpenChange` when the state must survive a reload or be set from elsewhere.

### Don't

- Don't hide information that is needed to complete the task on the page.
- Don't nest disclosures inside each other.
- Don't put the only way to save or submit inside a closed disclosure.

## Copy button

```tsx
<CopyButton value={order.id} label="Copy order number" />
```

- A small ghost icon button; `showLabel` adds the text.
- On click the value is copied, the icon turns into a green check for 1.6 seconds, and "Copied" is read out. If the browser refuses, "Couldn’t copy" is read out instead.
- `value` can be a function, read at the time of the click.

### When to use

- Use a copy button beside a value people paste elsewhere: an id, an order number, a link, a code.
- Use `showLabel` when the button stands alone, away from the value it copies.
- Use a share or export action instead for a whole record or file.

### Do

- Set `label` to what is copied ("Copy order number"); it is the accessible name and the tooltip.
- Place the button right after the value it copies.
- Pass a function as `value` when the value must be read at the time of the click, such as a link built from the current filters.

### Don't

- Don't keep the default `label` "Copy" when more than one copy button is on screen.
- Don't show a toast after copying; the button shows the result in place.
- Don't show the copy button without the value; the person sees what they copy.

## Code block

```tsx
<CodeBlock label="Request" language="json">{JSON.stringify(payload, null, 2)}</CodeBlock>

<CodeBlock language="tsx" fileName="OrdersPage.tsx" lineNumbers highlightLines={[4, 5]}>{source}</CodeBlock>
```

Code or data as written, in Geist Mono at 12px, with 10px corners. Long lines scroll sideways, or wrap with `wrap`.

| Prop | What it does |
|---|---|
| `language` | Highlights the code: `tsx`, `ts`, `jsx`, `js`, `html`, `css`, `json`, `yaml`, `sql`, `graphql`, `python`, `go` or `markdown` (`CODE_LANGUAGES`). Any other name, or none, shows the code as plain text. |
| `fileName`, `fileHref` | A bar over the code with the name and the copy button. With `fileHref` the name is a link, such as to the file in its repository: an address that starts with `/` goes through the app's router, others open in a new tab with an arrow icon. |
| `lineNumbers`, `startLine` | Numbers each line, from `startLine` for an excerpt of a longer file. |
| `highlightLines` | Marks lines by number with an accent tint and a 2px edge on the left. |
| `copy` | The copy button, on by default. Without a file name it sits over the top right corner and shows on hover or focus; on touch screens it always shows. |
| `wrap`, `maxHeight` | Wraps long lines; caps the height, past which the code scrolls. |
| `tone` | `tint` (default) is a light tint that follows the theme. `console` stays dark in both themes, for docs and terminal output. |
| `flush` | No corners, for a block that fills the bottom of a card or frame. |

- Highlighting uses `prism-react-renderer`. The colors are variables in `base.css` (`--code-keyword`, `--code-string` and the rest), set for the tint in light and dark and for the console. Each has a contrast of at least 4.5:1 on its block.
- Selected code has a blue background of its own (`--code-selection`), apart from the page's selection and the accent of marked lines, so a selection inside a marked line still shows.
- The line numbers come from a CSS counter, so selecting and copying the code leaves them out.
- The copy button copies the code as written, without a trailing line break.

### When to use

- Use a code block for a payload, a tool call's arguments, a command, a log line or an example that people read or copy as written.
- Use `Text mono` instead for a short code inside a sentence, such as an id.

### Do

- Format data before showing it, such as `JSON.stringify(value, null, 2)`, and pass `language="json"`.
- Give the block a `label` when there is more than one on screen; the copy button takes its name from it ("Copy request").
- Turn on `lineNumbers` when the text around the block refers to lines by number, and mark those lines with `highlightLines`.

### Don't

- Don't put prose in a code block; it loses wrapping and the type scale.
- Don't add a separate `CopyButton` beside a code block; it has its own.

## List button

```tsx
<Stack as="ul" gap={0.5} scroll>
  {list.map((c) => (
    <li key={c.id}><ListButton current={c.id === current.id} detail={c.when} onClick={() => open(c.id)}>{c.title}</ListButton></li>
  ))}
</Stack>
```

- A row that opens or picks something on the same page: a conversation in a side list, a saved view, a file in a picker.
- The title is medium weight, cut to one line; `detail` sits at the right in `subtle`, such as a date; `icon` leads it.
- `current` marks the row on show with the accent tint and `aria-current`. Hover is a light `ink` tint.

### When to use

- Use list buttons for a side list that switches what the rest of the screen shows.
- Use `LinkList` or links instead for rows that go to another page, and `Tabs` for two to five views that fit in a row.

### Do

- Mark exactly one row `current`, the one whose content is on show.
- Keep titles short; they are cut to one line.
- Put the rows in a `ul` with one `li` each, so the list is read as a list.

### Don't

- Don't put two lines of text in a list button; use a table or a list of `Person` rows for richer rows.

## Accessibility

- A field list is a real `dl`, so each value is read with its label.
- External links say "(opens in a new tab)" to screen readers.
- A disclosure is a button with `aria-expanded` and `aria-controls`; closed content is `inert`.
- The copy button is named by `label`, and the result is announced through `announce`.
- A code block's code area takes focus, so the keyboard can scroll it. Its `label` names it, and the file name is its caption.
- A list button is a real button, and the current one has `aria-current`, so screen readers say which row is on show.

## Why this design

- Labels above values fit any width and any length of value; a two-column label and value grid breaks down in a narrow panel.
- Showing the host of each link says where it goes before the click.
- A short confirmation in place, rather than a toast, keeps the result next to what was copied.

## Sources

- [Description list (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dl)
- [Disclosure pattern (WAI-ARIA)](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)
- [Clipboard writeText (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)
