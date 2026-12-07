# Details: field list, link list, disclosure, copy button

The facts of a record and the parts around them. Defined in `src/components/Details.tsx` (`FieldList`, `LinkList`, `Disclosure`, `CopyButton`).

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

## Link list

Links with where each one goes: related records, attachments, references, the sources of a summary.

```tsx
<LinkList numbered label="Sources" items={sources.map((s) => ({ title: s.title, href: s.url, snippet: s.excerpt }))} />
```

- Each row has the title (the link), then the host (`example.com`) or the path, then `meta` and an optional two-line `snippet`.
- An address that starts with `/` goes through the app's router; others open in a new tab.
- `numbered` puts a small number before each row, for sources cited by number in the text above ([1], [2]).

## Disclosure

Content behind a toggle: advanced settings, the raw data of a record, the working behind an answer.

```tsx
<Disclosure label="Raw data" meta="12 fields"><pre>{json}</pre></Disclosure>
```

A quiet button (an optional `icon`, the `label`, `meta`, and a chevron that turns when open), then the content, which slides open under it (`Collapse`). `open` and `onOpenChange` keep the state outside; `defaultOpen` starts it open.

## Copy button

```tsx
<CopyButton value={order.id} label="Copy order number" />
```

- A small ghost icon button; `showLabel` adds the text.
- On click the value is copied, the icon turns into a green check for 1.6 seconds, and "Copied" is read out. If the browser refuses, "Couldn’t copy" is read out instead.
- `value` can be a function, read at the time of the click.

## Accessibility

- A field list is a real `dl`, so each value is read with its label.
- External links say "(opens in a new tab)" to screen readers.
- A disclosure is a button with `aria-expanded` and `aria-controls`; closed content is `inert`.
- The copy button is named by `label`, and the result is announced through `announce`.

## Why this design

- Labels above values fit any width and any length of value; a two-column label and value grid breaks down in a narrow panel.
- Showing the host of each link says where it goes before the click.
- A short confirmation in place, rather than a toast, keeps the result next to what was copied.

## Sources

- [Description list (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dl)
- [Disclosure pattern (WAI-ARIA)](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)
- [Clipboard writeText (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)
