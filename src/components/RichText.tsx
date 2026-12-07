import { useEffect, useState } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Italic, Link as LinkIcon, List, ListOrdered } from 'lucide-react'
import { Button, cx } from './ui'

/**
 * The formatting a note can hold: bold, italic, bullet and numbered lists, and links. Nothing else is offered, so a
 * server can accept this set and refuse the rest.
 */
const extensions = [
  StarterKit.configure({
    heading: false,
    blockquote: false,
    codeBlock: false,
    code: false,
    strike: false,
    underline: false,
    horizontalRule: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } },
  }),
]

const EMPTY = { type: 'doc', content: [{ type: 'paragraph' }] }

/** The editor content as JSON text, to store. */
export const toBody = (editor: Editor): string => JSON.stringify(editor.getJSON())

/** Whether the document has no text. */
export const isBlank = (editor: Editor): boolean => editor.getText().trim().length === 0

function parse(body: string | null | undefined) {
  if (!body) return EMPTY
  try {
    return JSON.parse(body)
  } catch {
    return EMPTY
  }
}

function ToolButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cx('grid size-8 cursor-pointer place-items-center rounded-control border border-line text-ink-2 hover:bg-panel', active && 'border-accent bg-accent-soft text-accent')}
    >
      {children}
    </button>
  )
}

/**
 * A text box with a toolbar for that formatting. `body` is JSON text from toBody; `onReady` hands the editor to the
 * parent, which reads it with toBody and isBlank. `label` names the box.
 */
export function RichEditor({ body, onReady, label = 'Note' }: { body?: string | null; onReady: (editor: Editor) => void; label?: string }) {
  const editor = useEditor({
    extensions,
    content: parse(body),
    editorProps: { attributes: { 'aria-label': label, role: 'textbox', 'aria-multiline': 'true', class: 'rich-text min-h-[110px] max-h-[240px] overflow-y-auto px-3 py-2 outline-none' } },
  })
  const [linkOpen, setLinkOpen] = useState(false)
  const [href, setHref] = useState('')
  const [linkProblem, setLinkProblem] = useState(false)
  useEffect(() => {
    if (editor) onReady(editor)
  }, [editor, onReady])
  if (!editor) return null

  const openLink = () => {
    setHref(editor.getAttributes('link').href ?? '')
    setLinkProblem(false)
    setLinkOpen(true)
  }
  const applyLink = () => {
    const url = href.trim()
    if (url === '') editor.chain().focus().extendMarkRange('link').unsetLink().run()
    else if (/^https?:\/\//i.test(url)) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    else return setLinkProblem(true)
    setLinkOpen(false)
  }

  return (
    <div className="rounded-control border border-line bg-surface focus-within:border-accent">
      <div className="flex flex-wrap items-center gap-1 border-b border-line-soft p-1.5" role="toolbar" aria-label="Text formatting">
        <ToolButton label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="size-4" /></ToolButton>
        <ToolButton label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="size-4" /></ToolButton>
        <ToolButton label="Bulleted list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="size-4" /></ToolButton>
        <ToolButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="size-4" /></ToolButton>
        <ToolButton label="Link" active={editor.isActive('link')} onClick={openLink}><LinkIcon className="size-4" /></ToolButton>
        {linkOpen && (
          <span className="flex flex-wrap items-center gap-1.5">
            <input
              autoFocus
              value={href}
              onChange={(e) => { setHref(e.target.value); setLinkProblem(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink() } if (e.key === 'Escape') setLinkOpen(false) }}
              placeholder="https://…"
              aria-label="Link address"
              aria-invalid={linkProblem}
              className={cx('h-8 w-56 max-w-full rounded-control border bg-surface px-2 text-sm', linkProblem ? 'border-bad' : 'border-line')}
            />
            <Button size="sm" onClick={applyLink}>Apply</Button>
            <Button size="sm" variant="ghost" onClick={() => setLinkOpen(false)}>Cancel</Button>
            {linkProblem && <span role="alert" className="text-xs text-bad">Use an address that starts with http:// or https://</span>}
          </span>
        )}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}

/** A note as it was written, read only. */
export function RichView({ body }: { body: string }) {
  const editor = useEditor({ extensions, content: parse(body), editable: false, editorProps: { attributes: { class: 'rich-text text-sm' } } })
  useEffect(() => {
    editor?.commands.setContent(parse(body))
  }, [editor, body])
  return <EditorContent editor={editor} />
}
