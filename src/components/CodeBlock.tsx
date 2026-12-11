import { Highlight, type PrismTheme, type Token } from 'prism-react-renderer'
import type { CSSProperties, ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { Link } from '../lib/routing'
import { CopyButton } from './Details'
import { cx } from './ui'

/** The look of a code block: a light tint that follows the theme, or the dark console that stays dark in both themes. */
export type CodeBlockTone = 'tint' | 'console'

/** Language names a code block highlights, and the grammar each one is read with. Other names show the code as written. */
export const CODE_LANGUAGES: Readonly<Record<string, string>> = {
  tsx: 'tsx',
  ts: 'tsx',
  typescript: 'tsx',
  jsx: 'jsx',
  js: 'jsx',
  javascript: 'jsx',
  html: 'markup',
  xml: 'markup',
  svg: 'markup',
  css: 'css',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  sql: 'sql',
  graphql: 'graphql',
  python: 'python',
  py: 'python',
  go: 'go',
  markdown: 'markdown',
  md: 'markdown',
}

/**
 * The colors of highlighted code. Each one is a variable that base.css sets per tone and theme (`.code-block`), so one
 * theme object serves the tint in light and dark and the console.
 */
const THEME: PrismTheme = {
  plain: {},
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: 'var(--code-comment)', fontStyle: 'italic' } },
    { types: ['keyword', 'module', 'imports', 'exports', 'control-flow', 'atrule'], style: { color: 'var(--code-keyword)' } },
    { types: ['string', 'template-string', 'attr-value', 'char', 'regex', 'url'], style: { color: 'var(--code-string)' } },
    { types: ['number', 'boolean', 'null', 'undefined', 'constant'], style: { color: 'var(--code-number)' } },
    { types: ['function', 'method'], style: { color: 'var(--code-function)' } },
    { types: ['tag', 'selector'], style: { color: 'var(--code-tag)' } },
    { types: ['attr-name', 'property', 'property-access', 'key'], style: { color: 'var(--code-property)' } },
    { types: ['class-name', 'maybe-class-name', 'builtin'], style: { color: 'var(--code-type)' } },
    { types: ['punctuation', 'operator'], style: { color: 'var(--code-punctuation)' } },
  ],
}

export interface CodeBlockProps {
  /** The code, as written. A trailing line break is dropped. */
  children: string
  /** The language, which turns on highlighting: `tsx`, `ts`, `jsx`, `js`, `html`, `css`, `json`, `yaml`, `sql`, `graphql`, `python`, `go` or `markdown`. */
  language?: string
  /** A file name or title in a bar over the code. */
  fileName?: ReactNode
  /** Makes the file name a link, such as to the file in its repository. One that starts with `/` goes through the app's router; others open in a new tab. */
  fileHref?: string
  /** Numbers each line. The numbers are not part of the text, so selecting and copying leaves them out. */
  lineNumbers?: boolean
  /** The number of the first line, for an excerpt of a longer file. */
  startLine?: number
  /** Lines to mark, by their number (counted from `startLine`). */
  highlightLines?: readonly number[]
  /** Shows a button that copies the code. */
  copy?: boolean
  /** Wraps long lines instead of scrolling sideways. */
  wrap?: boolean
  /** The tallest the code area grows, in pixels; past it, it scrolls. */
  maxHeight?: number
  tone?: CodeBlockTone
  /** No corners, for a block that fills the bottom of a card or frame. */
  flush?: boolean
  /** The block's name for screen readers, such as "Response". */
  label?: string
  className?: string
}

function lineClass(marked: boolean, numbered: boolean, wrap: boolean) {
  return cx(
    'flex px-3',
    marked && 'code-line-marked',
    numbered && "before:mr-4 before:w-[var(--gutter)] before:flex-none before:select-none before:text-right before:text-[var(--code-gutter)] before:content-[counter(line)] [counter-increment:line]",
    wrap ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : 'whitespace-pre',
  )
}

const fileClass = 'code-block-file min-w-0 truncate rounded-chip font-mono text-xs transition-colors'

/** The file name in the bar: text, or a link when it has an address. */
function FileName({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return <span className="min-w-0 truncate font-mono text-xs">{children}</span>
  if (href.startsWith('/')) return <Link to={href} className={fileClass}>{children}</Link>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cx(fileClass, 'inline-flex items-center gap-1')}>
      <span className="truncate">{children}</span>
      <ExternalLink className="size-3 flex-none opacity-70" aria-hidden />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/**
 * Code or data shown as written, in Geist Mono: a JSON payload, a tool call's arguments, a command, an example in a doc.
 * `language` highlights it; `fileName` puts a bar with the name over it, a link with `fileHref`; `lineNumbers` numbers the lines and
 * `highlightLines` marks some. The copy button copies the code as written. Long lines scroll sideways unless `wrap`.
 */
export function CodeBlock({
  children,
  language,
  fileName,
  fileHref,
  lineNumbers = false,
  startLine = 1,
  highlightLines,
  copy = true,
  wrap = false,
  maxHeight,
  tone = 'tint',
  flush = false,
  label,
  className,
}: CodeBlockProps) {
  const code = children.replace(/\r\n/g, '\n').replace(/\n$/, '')
  const grammar = language ? CODE_LANGUAGES[language.toLowerCase()] : undefined
  const marked = new Set(highlightLines)
  const lastLine = startLine + code.split('\n').length - 1
  const codeStyle = {
    counterReset: `line ${startLine - 1}`,
    '--gutter': `${String(lastLine).length}ch`,
  } as CSSProperties

  // Each line is a row; a line break ends every row but the last, so the text of the block is the code as written
  const renderLines = (lines: ReactNode[][]) =>
    lines.map((tokens, i) => (
      <span key={i} className={lineClass(marked.has(startLine + i), lineNumbers, wrap)}>
        <span className="min-w-0">
          {tokens}
          {i < lines.length - 1 && '\n'}
        </span>
      </span>
    ))

  const pre = (body: ReactNode) => (
    <pre
      aria-label={label}
      data-language={grammar ? language : undefined}
      // A scroll area takes focus, so the keyboard can scroll it
      tabIndex={0}
      style={maxHeight ? { maxHeight } : undefined}
      className="overflow-auto py-2.5 font-mono text-xs leading-relaxed outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <code style={codeStyle} className={cx('block', !wrap && 'w-max min-w-full')}>{body}</code>
    </pre>
  )

  const copyButton = copy && <CopyButton value={code} label={label ? `Copy ${label.toLowerCase()}` : 'Copy code'} />

  return (
    <figure
      data-tone={tone}
      className={cx(
        'code-block relative m-0 flex min-w-0 flex-col overflow-hidden',
        tone === 'console' ? 'bg-console text-on-console' : 'bg-ink/[0.045] text-ink-2',
        !flush && 'rounded-control',
        className,
      )}
    >
      {fileName ? (
        <figcaption className="code-block-bar flex items-center justify-between gap-2 border-b py-1 pl-3 pr-1">
          <FileName href={fileHref}>{fileName}</FileName>
          {copyButton}
        </figcaption>
      ) : (
        // Over the code's top right corner, shown on hover or focus where there is a pointer that hovers
        copyButton && <div className="code-block-copy absolute right-1 top-1 z-[1] transition-opacity">{copyButton}</div>
      )}
      {grammar ? (
        <Highlight code={code} language={grammar} theme={THEME}>
          {({ tokens, getTokenProps }) =>
            pre(renderLines(tokens.map((line: Token[]) => line.map((token, t) => <span key={t} {...getTokenProps({ token })} />))))
          }
        </Highlight>
      ) : (
        pre(renderLines(code.split('\n').map((line) => [line])))
      )}
    </figure>
  )
}
