# Text: Markdown

How text written in Markdown is shown: help text, descriptions, release notes, imported content, replies from an assistant. Defined in `src/components/Markdown.tsx` (`Markdown`), with the caret in `src/styles/base.css` (`.md-caret`).

## Markdown

```tsx
<Markdown>{record.description}</Markdown>
```

The text becomes React elements; nothing is written as HTML. It uses the app's type:

| Markdown | Shown as |
|---|---|
| Paragraph | 14px body text in `ink-2`, 12px between blocks |
| `#`, `##`, `###` | `h2` 18px, `h3` 16px, `h4` 14px, all semibold in `ink`. Headings start at `h2`, as the text sits under a page or card title |
| `**bold**`, `*italic*`, `~~struck~~` | Semibold in `ink`, italic, struck |
| `` `code` `` | Geist Mono on a light gray box |
| `[text](url)`, a bare `https://` address | The text link style. A link that leaves the app opens in a new tab |
| `-`, `*`, `1.` lists | Bullets and numbers in `subtle`; an item indented under another is a nested list. `- [x]` is a checked box |
| `>` | A block quote: muted text with a 2px line on the left |
| Fenced code | A `CodeBlock`: highlighted when the language after the fence is one it knows, with a copy button; it scrolls sideways when a line is long |
| A table (a row of bars, then `---`) | The table heading style, rows with a light line between them; `---:` aligns right. It scrolls sideways in a narrow column |
| `---` | A light rule |

`highlight` replaces the `CodeBlock` of fenced code with the app's own highlighter. It is given the code and the language after the fence and returns what to draw, so an app can use the highlighter it already has:

```tsx
<Markdown highlight={(code, language) => <Highlighted code={code} language={language} />}>{text}</Markdown>
```

### When to use

- Use `Markdown` to show text that was written or stored as Markdown: help text, descriptions, release notes, imported content, an assistant's replies.
- Use it for text from any source, including people and models; it renders no HTML.
- Use plain text in a `p` instead when the text never has formatting, and `RichView` when the text was written in the rich text editor.

### Do

- Write headings in the text from `#`; they render from `h2` down, under the page or card title.
- Pass `highlight` when the app already has a code highlighter.
- Set `streaming` while the text is still arriving, and turn it off when it is complete.
- Keep link text clear about where it goes, since a link that leaves the app opens in a new tab.

### Don't

- Don't convert the text to HTML and inject it; pass the Markdown string as the child.
- Don't rely on images, footnotes, reference links or HTML blocks; they are not rendered.
- Don't wrap `Markdown` in your own type styles; it uses the app's type and spacing.
- Don't leave `streaming` on after the text is complete, or the caret keeps blinking and the block stays `aria-busy`.

## Safety

- Raw HTML in the text is shown as text.
- Only `http:`, `https:` and `mailto:` addresses and paths in the app (`/`, `./`, `#`) become links. Anything else, such as `javascript:`, stays plain text.
- External links get `rel="noopener noreferrer"`.

This makes it safe for text from anyone, including a model's reply. It does not cover every CommonMark rule: there are no reference links, footnotes, images or HTML blocks.

## Text that is still arriving

`streaming` marks text that is still being written, such as a reply that arrives a few words at a time:

```tsx
<Markdown streaming={!done}>{text}</Markdown>
```

- Every update renders as far as the text goes. A fence that is not closed yet shows as a code block, an emphasis marker without its pair shows as the character, and a table shows once its divider row has arrived.
- A 2px accent caret blinks after the last character, once a second. Under reduced motion it stays on.
- The block is `aria-busy` while streaming, so a screen reader in a live region (`FollowScroll`) reads it once it is complete, not word by word.

## Rich text

`RichEditor` is a text box with a formatting toolbar: bold, italic, bulleted and numbered lists, and links (`http://` or `https://` only). `RichView` shows the result, read only. Both are in the separate entry `@sarvika/drawingbook/rich-text` (`src/rich-text.ts`, `src/components/RichText.tsx`), so only apps that use them need the Tiptap packages. The content is stored as JSON text: `toBody(editor)` reads it, and `isBlank(editor)` says whether it has no text.

```tsx
import { RichEditor, RichView, isBlank, toBody } from '@sarvika/drawingbook/rich-text'

import type { Editor } from '@tiptap/react'

function NoteForm({ note, onSave }: { note: string | null; onSave: (body: string) => void }) {
  const [editor, setEditor] = useState<Editor | null>(null)
  return (
    <>
      <RichEditor label="Note" body={note} onReady={setEditor} />
      <Button onClick={() => editor && !isBlank(editor) && onSave(toBody(editor))}>Save</Button>
    </>
  )
}

<RichView body={record.note} />
```

### When to use

- Use `RichEditor` for a note or description where a person needs bold, italic, lists or links.
- Use `RichView` to show what was written in the editor.
- Use a `Textarea` instead for plain text, and `SubmitField` for a message that is sent on its own.
- Use `Markdown` instead to show text that was written or stored as Markdown.

### Do

- Store the value from `toBody` as it is, and pass it back as `body` to edit or show it.
- Check `isBlank` before saving, so a body with no text is not stored.
- Name the box with `label` ("Note" by default).
- Import from `@sarvika/drawingbook/rich-text`, not the main entry.

### Don't

- Don't expect headings, quotes, code or strikethrough; the editor offers only bold, italic, lists and links.
- Don't store the editor's HTML; store the JSON from `toBody`, which a server can check against the allowed set.
- Don't use the editor for a short single-line field such as a name or a title.

## Accessibility

- Headings keep the page's order: the text's top heading is an `h2`.
- A task box is a disabled checkbox named "Done" or "Not done".
- A table has real heading cells (`th scope="col"`).
- Links that open a new tab say so only through the browser; keep their text clear about where they go.

## Why this design

- Markdown is what people and models write, and what most tools export. Rendering it to elements, with no HTML pass, removes the need for a sanitizer.
- A subset keeps the renderer small and dependency-free. The parts left out (images, footnotes, reference links) rarely appear in work app text.
- Rendering partial input as it is, rather than waiting for a full block, keeps the text steady while it grows: each update only adds to the end.

## Sources

- [CommonMark spec](https://spec.commonmark.org/)
- [GitHub Flavored Markdown spec (tables, task lists, strikethrough)](https://github.github.com/gfm/)
- [aria-busy (MDN)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy)
- [OWASP cross-site scripting prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
