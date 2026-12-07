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
| Fenced code | A gray box with Geist Mono 13px; it scrolls sideways when a line is long |
| A table (a row of bars, then `---`) | The table heading style, rows with a light line between them; `---:` aligns right. It scrolls sideways in a narrow column |
| `---` | A light rule |

`highlight` styles fenced code. It is given the code and the language after the fence and returns what to draw, so an app can use the highlighter it already has:

```tsx
<Markdown highlight={(code, language) => <Highlighted code={code} language={language} />}>{text}</Markdown>
```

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
