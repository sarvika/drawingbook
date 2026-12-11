# Feeds: follow scroll, entry, submit field, dots

Entries in time order with a field to add to them: a comment thread, a record's history, a job log, a conversation. Defined in `src/components/Feed.tsx` (`FollowScroll`, `Entry`, `Dots`) and `src/components/SubmitField.tsx` (`SubmitField`), with the motion in `src/styles/base.css` (`.entry-in`, `.dots`).

## Feed

A feed is a `FollowScroll` that holds `Entry` items in time order, with `Dots` for something still being written. The sections below describe each part.

### When to use

- Use a feed for entries that are added over time and read in order: comments on a record, a record's history, a job log.
- Use `Dots` inline for a reply or entry that is being written; use `Spinner` or a skeleton instead for a region that is loading.
- Use a table instead when the entries are records to sort, filter or compare, and a `StepList` for the steps of a running job.

### Do

- Give `FollowScroll` a height (`height`, or `grow` in a column of a fixed height) and a `label`.
- Keep the default `role="log"` when new entries should be read out as they arrive.
- Pass `appear` only to entries added after the feed first shows.
- Use `continued` for consecutive entries by the same author, and `seed` so an author keeps the same avatar color.
- Show `status="pending"` while an entry is sending, and `status="failed"` with `onRetry` when it did not send.

### Don't

- Don't scroll the feed to the end yourself while the person has scrolled up to read; `FollowScroll` handles it.
- Don't put a feed in a region without a height, or it grows with its content and never scrolls.
- Don't put an action the person needs to see at once in `actions`; that row stays hidden until hover or focus on a pointer screen.
- Don't use `Dots` as the only loading state for a whole region.

## Follow scroll

A scroll area that keeps its end in view while content is added or grows.

```tsx
<FollowScroll label="Comments" height={384} gap={4}>
  {comments.map((c) => <Entry key={c.id} name={c.author} time={c.time}>{c.text}</Entry>)}
</FollowScroll>
```

- `gap` sets the space between entries (default 12px) and `padding` the space around them (default 16px), on the scale of `Stack`.
- `height` gives it a fixed height; `grow` makes it take the free height of the flex column around it, such as a `Surface` with a `height`.

- It opens at the end.
- While the end is in view (within 32px), new or growing content keeps it there.
- When the person has scrolled up to read, it stays where they are, and a "Jump to latest" button appears at the bottom. The button scrolls smoothly to the end (at once under reduced motion) and starts following again. Scrolling back down by hand does the same.
- It needs a height: give it one (`h-96`, `flex-1` in a column), or it grows with its content.
- Sticky table headings inside it stick to its top, not under the app header.
- `role="log"` (default) reads new entries out politely as they are added. `role="region"` is for content that should only be read when the person moves into it.

## Entry

One entry of a feed: a comment, a note, a change, a message.

```tsx
<Entry name="Maya Chen" seed={user.id} time="2:14 PM" dateTime="2026-12-07T14:14" actions={<CopyButton value={text} />}>
  Moved the order to shipped.
</Entry>
```

| Part | How |
|---|---|
| Avatar | 28px on the left, from `name`, `src` and `seed`. `avatar` replaces it (an app or bot mark); `avatar={null}` leaves the space out |
| Head | The name (semibold), the time (`time` element, `subtle`) and `meta` ("edited") on one line |
| Body | 14px text. `tone="accent"` or `"muted"` puts it in a box |
| Actions | A row of small ghost buttons under the body. They show on hover and focus, and always on touch screens |
| Continued | `continued` leaves out the avatar and name for the next entry by the same author, and keeps the indent |

`status="pending"` fades the entry and adds "Sending"; `status="failed"` adds "Not sent" in red and, with `onRetry`, a Retry button.

## Submit field

A text field with a send button.

```tsx
<SubmitField label="Comment" value={text} onChange={setText} onSubmit={(t) => { post(t); setText('') }} placeholder="Add a comment" />
```

- It grows with its text from one line to `maxRows` (8), then scrolls.
- `submitOn="enter"` (default): Enter sends, Shift+Enter starts a new line. `submitOn="mod-enter"`: Enter starts a new line, ⌘Enter or Ctrl+Enter sends; use it for longer text such as notes. Text being composed with an input method is never sent by Enter.
- The send button is off while the text is empty.
- `busy`: what was sent is being worked on. The field stays editable but does not send. With `onStop`, the button becomes Stop.
- `before` holds controls on the left of the bottom row (attach, a picker); `hint` holds a short line (the key hint, a count).
- The caller clears `value` once it has taken the text, so a failed send can keep it.

`Textarea` also takes `autosize` and `maxRows` on its own, for a form field that grows.

### When to use

- Use `SubmitField` under a feed or conversation, where the text is sent on its own rather than as part of a form.
- Use `submitOn="mod-enter"` for longer text where line breaks are common, such as notes.
- Use a `Textarea` with `autosize` instead for a field that is part of a form with its own Save button.

### Do

- Give it a `label`, even when the `placeholder` says what to write.
- Clear `value` in `onSubmit` once the text has been taken, and keep it when the send fails.
- Set `busy` while the sent text is being worked on, and pass `onStop` when that work can be stopped.
- Put attach or picker controls in `before`, and a key hint or a count in `hint`.

### Don't

- Don't clear the field before the send succeeds.
- Don't disable the field while `busy`; the person can keep writing the next message.
- Don't use `placeholder` as the only name of the field.
- Don't raise `maxRows` so far that the field pushes the feed off screen.

## Dots

Three dots that rise in turn: something is being written or worked on, inline with text.

```tsx
<Dots label="Writing a reply" />
```

The label is read out once (`role="status"`). For a region that is loading, use `Spinner` or a skeleton ([states.md](states.md)).

## In a conversation

The same parts make a conversation:

- The thread is a `FollowScroll`.
- The person's own entries use `align="end" tone="accent"`: on the right, in a soft indigo box, without the avatar and name.
- The other side's entries are plain, full-width text, so tables and cards in them have room. Their text is usually `Markdown`.
- `Dots` stands in for a reply that has not started.
- `SubmitField` sits under the thread, with `busy` and `onStop` while a reply is being written.
- Suggested questions are a `ChipGroup` above the field.

```tsx
<Surface height="32rem">
  <FollowScroll label="Conversation" grow gap={5}>
    {messages.map((m) => m.mine ? (
      <Entry key={m.id} align="end" tone="accent" time={m.time}>{m.text}</Entry>
    ) : (
      <Entry key={m.id} name="Assistant" avatar={<IconMark icon={Sparkles} />} actions={<CopyButton value={m.text} />}>
        <Markdown streaming={m.streaming}>{m.text}</Markdown>
      </Entry>
    ))}
  </FollowScroll>
  <Stack padding={4}>
    <SubmitField label="Message" value={draft} onChange={setDraft} onSubmit={send} busy={replying} onStop={stop} />
  </Stack>
</Surface>
```

To connect a conversation to an agent, see [agents.md](agents.md).

### When to use

- Use this layout for a conversation between a person and an assistant, or between two people, in a panel or a page.
- Use a plain feed instead for comments or history, where every entry has an author line and none is aligned to the end.
- Use the AG-UI layout in [agents.md](agents.md) when the replies come from an agent.

### Do

- Mark the person's own entries with `align="end" tone="accent"`, and leave the other side's entries plain and full width.
- Render the other side's text with `Markdown`, and set `streaming` while it is still arriving.
- Show `Dots` until a reply starts, then replace them with the reply.
- Set `busy` and `onStop` on the `SubmitField` while a reply is being written.
- Put suggested questions in a `ChipGroup` above the field.

### Don't

- Don't put the other side's replies in boxes; tables and cards in them need the full width.
- Don't move the reader to the end while they are reading an earlier reply.
- Don't show both `Dots` and a streaming reply for the same message.
- Don't pass `appear` to the entries that are there when the conversation opens.

## Motion

| What | Motion |
|---|---|
| New entry (`appear`) | Rises 4px and fades in, 200ms |
| Jump to latest | Pops in, 160ms; the scroll is smooth |
| Dots | Rise and fade in turn, 1.2s loop. Under reduced motion they pulse together without moving |
| Field growing | No animation: the height follows the text |

Entries present when the feed first shows do not animate.

## Accessibility

- The feed is a named `log` (or region) and can be focused, so the arrow keys and Page Up and Page Down scroll it.
- Each entry is an `article` named by its author and time.
- Text that is still changing (`Markdown streaming`) is `aria-busy`, so the log reads it once, when complete.
- The field has a name (`label`); its button is named "Send" or "Stop".
- "Not sent" is an alert; Retry is a real button.
- Hidden actions are still in the Tab order and appear on focus.

## Why this design

- Following the end only while the reader is there, with a button to return, is how chat and log viewers keep new content from pulling a reader away from what they are reading.
- Plain, full-width replies (no bubble) leave room for tables, code and cards; only the short entries of the person are boxed, to tell the two sides apart at a glance.
- Enter to send suits short text; Mod+Enter suits notes where line breaks are common. Ignoring Enter during input-method composition keeps languages that use it working.

## Sources

- [log role (MDN)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role)
- [aria-busy (MDN)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy)
- [Scrollable regions must have keyboard access (axe)](https://dequeuniversity.com/rules/axe/4.10/scrollable-region-focusable)
- [KeyboardEvent.isComposing (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing)
- [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
