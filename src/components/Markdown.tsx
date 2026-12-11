import { Fragment, type ReactNode } from 'react'
import { CodeBlock } from './CodeBlock'
import { cx } from './ui'

/*
 * Markdown to React elements. The subset: paragraphs, headings, bold, italic, strikethrough, inline code, links, bare
 * URLs, bulleted and numbered lists (nested by indent), task boxes, block quotes, fenced code, tables and rules. Raw HTML
 * is shown as text, and only http, https and mailto links and relative paths become links, so the input can come from
 * anyone. Input cut off part way (a fence or emphasis not yet closed, a table without its divider) renders as far as it
 * goes, so text that is still arriving can be shown as it grows.
 */

type Block =
  | { kind: 'p'; text: string }
  | { kind: 'h'; level: number; text: string }
  | { kind: 'code'; lang?: string; text: string; open: boolean }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'list'; ordered: boolean; start: number; items: ListItem[] }
  | { kind: 'table'; align: Align[]; head: string[]; rows: string[][] }
  | { kind: 'hr' }

type Align = 'left' | 'right' | 'center' | undefined

interface ListItem {
  blocks: Block[]
  checked?: boolean
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/
const RULE = /^ {0,3}([-*_])(\s*\1){2,}\s*$/
const QUOTE = /^ {0,3}>\s?(.*)$/
const ITEM = /^( *)([-*+]|\d{1,9}[.)])\s+(.*)$/
const TABLE_DIVIDER = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/

const indentOf = (line: string): number => line.length - line.trimStart().length
const isBlank = (line: string): boolean => line.trim() === ''

/** Splits a table row into its cells. A backslash before a bar keeps it in the cell. */
function cells(line: string): string[] {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1)
  return s.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))
}

function alignOf(cell: string): Align {
  const left = cell.startsWith(':')
  const right = cell.endsWith(':')
  return left && right ? 'center' : right ? 'right' : left ? 'left' : undefined
}

/** True when a line starts a block other than a paragraph, so a paragraph ends before it. */
function startsBlock(line: string): boolean {
  return FENCE.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line) || ITEM.test(line)
}

function parseBlocks(lines: string[]): Block[] {
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i] ?? ''
    if (isBlank(line)) {
      i++
      continue
    }

    const fence = FENCE.exec(line)
    if (fence) {
      const mark = fence[1] ?? '```'
      const body: string[] = []
      i++
      let open = true
      while (i < lines.length) {
        const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(lines[i] ?? '')
        if (close && close[1]![0] === mark[0] && close[1]!.length >= mark.length) {
          open = false
          i++
          break
        }
        body.push(lines[i] ?? '')
        i++
      }
      blocks.push({ kind: 'code', lang: fence[2] || undefined, text: body.join('\n'), open })
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      blocks.push({ kind: 'h', level: heading[1]!.length, text: heading[2] ?? '' })
      i++
      continue
    }

    if (RULE.test(line)) {
      blocks.push({ kind: 'hr' })
      i++
      continue
    }

    if (QUOTE.test(line)) {
      const inner: string[] = []
      while (i < lines.length && !isBlank(lines[i] ?? '') && (QUOTE.test(lines[i] ?? '') || !startsBlock(lines[i] ?? ''))) {
        const m = QUOTE.exec(lines[i] ?? '')
        inner.push(m ? (m[1] ?? '') : (lines[i] ?? ''))
        i++
      }
      blocks.push({ kind: 'quote', blocks: parseBlocks(inner) })
      continue
    }

    const item = ITEM.exec(line)
    if (item) {
      const [list, next] = parseList(lines, i)
      blocks.push(list)
      i = next
      continue
    }

    // A table: a row with a bar, then the divider row. Without the divider yet (still arriving), it stays a paragraph.
    if (line.includes('|') && TABLE_DIVIDER.test(lines[i + 1] ?? '') && (lines[i + 1] ?? '').includes('-')) {
      const head = cells(line)
      const align = cells(lines[i + 1] ?? '').map(alignOf)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && !isBlank(lines[i] ?? '') && (lines[i] ?? '').includes('|')) {
        rows.push(cells(lines[i] ?? ''))
        i++
      }
      blocks.push({ kind: 'table', align, head, rows })
      continue
    }

    const para: string[] = []
    while (i < lines.length && !isBlank(lines[i] ?? '') && (para.length === 0 || !startsBlock(lines[i] ?? ''))) {
      // A table that starts under a paragraph line ends the paragraph
      if (para.length > 0 && (lines[i] ?? '').includes('|') && TABLE_DIVIDER.test(lines[i + 1] ?? '')) break
      para.push((lines[i] ?? '').trim())
      i++
    }
    blocks.push({ kind: 'p', text: para.join('\n') })
  }
  return blocks
}

/** Reads one list from line `from`: its items, each with the lines indented under it. Returns the list and the next line. */
function parseList(lines: string[], from: number): [Block, number] {
  const first = ITEM.exec(lines[from] ?? '')!
  const base = first[1]!.length
  const ordered = /\d/.test(first[2]!)
  const items: ListItem[] = []
  let i = from
  while (i < lines.length) {
    const m = ITEM.exec(lines[i] ?? '')
    if (!m || m[1]!.length !== base || /\d/.test(m[2]!) !== ordered) break
    const contentIndent = base + m[2]!.length + 1
    const body: string[] = [m[3] ?? '']
    i++
    while (i < lines.length) {
      const l = lines[i] ?? ''
      if (isBlank(l)) {
        // A blank line keeps the item open only when the next line is indented under it
        const next = lines[i + 1]
        if (next !== undefined && !isBlank(next) && indentOf(next) > base) {
          body.push('')
          i++
          continue
        }
        break
      }
      const sub = ITEM.exec(l)
      if (sub && sub[1]!.length <= base) break
      if (indentOf(l) <= base && startsBlock(l)) break
      body.push(indentOf(l) >= contentIndent ? l.slice(contentIndent) : l.trimStart())
      i++
    }
    const task = /^\[([ xX])\]\s+/.exec(body[0] ?? '')
    if (task) body[0] = (body[0] ?? '').slice(task[0].length)
    items.push({ blocks: parseBlocks(body), checked: task ? task[1] !== ' ' : undefined })
  }
  return [{ kind: 'list', ordered, start: ordered ? Number.parseInt(first[2]!, 10) : 1, items }, i]
}

/* ---------- Inline text ---------- */

const SAFE_URL = /^(https?:|mailto:|\/|#|\.{0,2}\/)/i
const safeHref = (url: string): string | undefined => (SAFE_URL.test(url.trim()) ? url.trim() : undefined)

/** Finds the closing `mark` after `from`, not escaped. */
function closing(text: string, mark: string, from: number): number {
  let at = text.indexOf(mark, from)
  while (at > 0 && text[at - 1] === '\\') at = text.indexOf(mark, at + mark.length)
  return at
}

function inline(text: string, key = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  let plain = ''
  let n = 0
  const flush = () => {
    if (plain) out.push(plain)
    plain = ''
  }
  const push = (node: ReactNode) => {
    flush()
    out.push(<Fragment key={`${key}-${n++}`}>{node}</Fragment>)
  }

  let i = 0
  while (i < text.length) {
    const c = text[i]!
    const rest = text.slice(i)

    if (c === '\\' && i + 1 < text.length && /[\\`*_[\]()#+\-.!|~>]/.test(text[i + 1]!)) {
      plain += text[i + 1]
      i += 2
      continue
    }

    if (c === '\n') {
      // A line break inside a paragraph is a space, unless the line ended with two spaces or a backslash
      if (plain.endsWith('  ')) {
        plain = plain.trimEnd()
        push(<br />)
      } else plain += ' '
      i++
      continue
    }

    if (c === '`') {
      const ticks = /^`+/.exec(rest)![0]
      const end = text.indexOf(ticks, i + ticks.length)
      if (end > 0) {
        push(<code className="rounded-chip bg-ink/[0.06] px-1 py-px font-mono text-[0.9em]">{text.slice(i + ticks.length, end).trim()}</code>)
        i = end + ticks.length
        continue
      }
    }

    if (rest.startsWith('**') || rest.startsWith('__')) {
      const mark = rest.slice(0, 2)
      const end = closing(text, mark, i + 2)
      if (end > i + 2) {
        push(<strong className="font-semibold text-ink">{inline(text.slice(i + 2, end), `${key}-b${n}`)}</strong>)
        i = end + 2
        continue
      }
    }

    if (rest.startsWith('~~')) {
      const end = closing(text, '~~', i + 2)
      if (end > i + 2) {
        push(<del>{inline(text.slice(i + 2, end), `${key}-s${n}`)}</del>)
        i = end + 2
        continue
      }
    }

    if ((c === '*' || c === '_') && text[i + 1] !== ' ' && text[i + 1] !== c) {
      // An underscore inside a word (snake_case) is not emphasis
      const wordBefore = c === '_' && /\w/.test(text[i - 1] ?? '')
      const end = wordBefore ? -1 : closing(text, c, i + 1)
      if (end > i + 1 && text[end - 1] !== ' ' && !(c === '_' && /\w/.test(text[end + 1] ?? ''))) {
        push(<em>{inline(text.slice(i + 1, end), `${key}-e${n}`)}</em>)
        i = end + 1
        continue
      }
    }

    if (c === '[') {
      const m = /^\[([^\]]*)\]\(([^)\s]*)(?:\s+"[^"]*")?\)/.exec(rest)
      if (m) {
        const href = safeHref(m[2] ?? '')
        const label = inline(m[1] || m[2] || '', `${key}-l${n}`)
        push(href ? <MdLink href={href}>{label}</MdLink> : <>{label}</>)
        i += m[0].length
        continue
      }
    }

    if ((c === 'h' || c === 'w') && /^(https?:\/\/|www\.)/.test(rest) && !/\w/.test(text[i - 1] ?? '')) {
      const m = /^(https?:\/\/|www\.)[^\s<]+[^\s<.,:;"')\]!?]/.exec(rest)
      if (m) {
        push(<MdLink href={m[0].startsWith('www.') ? `https://${m[0]}` : m[0]}>{m[0]}</MdLink>)
        i += m[0].length
        continue
      }
    }

    plain += c
    i++
  }
  flush()
  return out
}

function MdLink({ href, children }: { href: string; children: ReactNode }) {
  const external = /^(https?:|mailto:)/i.test(href)
  return (
    <a
      href={href}
      {...(external && !href.startsWith('mailto:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="rounded-chip text-accent underline decoration-accent/35 decoration-1 underline-offset-[3px] transition-colors hover:text-accent-strong hover:decoration-current"
    >
      {children}
    </a>
  )
}

/* ---------- Rendering ---------- */

const headingClass: Record<number, string> = {
  1: 'text-lg font-semibold',
  2: 'text-base font-semibold',
  3: 'text-sm font-semibold',
}

const alignClass = (a: Align) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left')

interface RenderOptions {
  highlight?: (code: string, language: string | undefined) => ReactNode
}

function renderBlocks(blocks: Block[], opts: RenderOptions, tail: ReactNode, key: string, tight = false): ReactNode[] {
  return blocks.map((b, i) => {
    const last = i === blocks.length - 1
    const end = last ? tail : null
    const k = `${key}-${i}`
    switch (b.kind) {
      case 'p':
        return tight ? <Fragment key={k}>{inline(b.text, k)}{end}</Fragment> : <p key={k}>{inline(b.text, k)}{end}</p>
      case 'h': {
        const Tag = `h${Math.min(6, b.level + 1)}` as 'h2'
        return <Tag key={k} className={cx('text-ink', headingClass[b.level] ?? 'text-sm font-semibold')}>{inline(b.text, k)}{end}</Tag>
      }
      case 'hr':
        return <hr key={k} className="border-line-soft" />
      case 'code':
        // The app's own highlighter, when given; otherwise a CodeBlock, which highlights the languages it knows
        if (opts.highlight) {
          return (
            <pre key={k} data-language={b.lang} className="overflow-x-auto rounded-control bg-ink/[0.045] px-3.5 py-3 font-mono text-[0.8125rem] leading-relaxed text-ink">
              <code>{opts.highlight(b.text, b.lang)}{end}</code>
            </pre>
          )
        }
        return <Fragment key={k}><CodeBlock language={b.lang}>{b.text}</CodeBlock>{end}</Fragment>
      case 'quote':
        return <blockquote key={k} className="flex flex-col gap-2 border-l-2 border-line pl-3 text-muted">{renderBlocks(b.blocks, opts, end, k)}</blockquote>
      case 'list': {
        const tightItems = b.items.every((it) => it.blocks.length <= 1 || it.blocks.slice(1).every((x) => x.kind === 'list'))
        const items = b.items.map((it, j) => (
          <li key={j} className={cx('pl-1', it.checked !== undefined && 'list-none -ml-5 flex items-start gap-2')}>
            {it.checked !== undefined && <input type="checkbox" checked={it.checked} readOnly disabled aria-label={it.checked ? 'Done' : 'Not done'} className="mt-0.5" />}
            <div className={cx(tightItems ? 'contents' : 'flex flex-col gap-2')}>
              {renderBlocks(it.blocks, opts, last && j === b.items.length - 1 ? tail : null, `${k}-${j}`, tightItems && it.blocks[0]?.kind === 'p')}
            </div>
          </li>
        ))
        return b.ordered ? (
          <ol key={k} start={b.start === 1 ? undefined : b.start} className="flex list-decimal flex-col gap-1 pl-5 marker:text-subtle">{items}</ol>
        ) : (
          <ul key={k} className="flex list-disc flex-col gap-1 pl-5 marker:text-subtle">{items}</ul>
        )
      }
      case 'table':
        return (
          <div key={k} className="max-w-full overflow-x-auto rounded-control ring-1 ring-line-soft">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-panel text-xs text-muted">
                  {b.head.map((h, j) => <th key={j} scope="col" className={cx('h-9 px-3 font-medium', alignClass(b.align[j]))}>{inline(h, `${k}-h${j}`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r} className="border-t border-line-soft">
                    {b.head.map((_, j) => <td key={j} className={cx('tabular h-10 px-3', alignClass(b.align[j]))}>{inline(row[j] ?? '', `${k}-${r}-${j}`)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            {end}
          </div>
        )
    }
  })
}

export interface MarkdownProps {
  /** The Markdown text. */
  children: string
  /** The text is still arriving: a caret shows after the last character. */
  streaming?: boolean
  /** Styles the code of a fenced block, given its text and the language named after the fence, in place of `CodeBlock`. */
  highlight?: (code: string, language: string | undefined) => ReactNode
  className?: string
}

/**
 * Text written in Markdown, shown in the app's type: 14px body, semibold headings one step above it, lists, fenced code in
 * a `CodeBlock` and tables with the table heading style. Headings start at `h2`, as the text sits
 * under a page or card title. Links that leave the app open in a new tab.
 */
export function Markdown({ children, streaming = false, highlight, className }: MarkdownProps) {
  const blocks = parseBlocks(children.replace(/\r\n?/g, '\n').split('\n'))
  const caret = streaming ? <span className="md-caret" aria-hidden /> : null
  return (
    <div className={cx('flex min-w-0 flex-col gap-3 text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]', className)} aria-busy={streaming || undefined}>
      {renderBlocks(blocks, { highlight }, caret, 'md')}
      {blocks.length === 0 && caret}
    </div>
  )
}

export default Markdown
