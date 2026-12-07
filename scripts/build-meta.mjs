// Writes dist/meta.json: the source of every component and helper file (for documentation sites that show props and
// code), and the design docs in docs/. Keys are paths relative to src/ and to docs/.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))

const files = (dir, test) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && test(e.name))
    .map((e) => resolve(e.parentPath, e.name))
    .sort()

const read = (base, list) => Object.fromEntries(list.map((f) => [relative(base, f), readFileSync(f, 'utf8')]))

const src = resolve(root, 'src')
const docs = resolve(root, 'docs')
const meta = {
  name: pkg.name,
  version: pkg.version,
  sources: read(src, files(src, (n) => /\.(ts|tsx|css)$/.test(n) && !/\.test\.tsx?$/.test(n) && n !== 'setup.ts')),
  docs: read(docs, files(docs, (n) => n.endsWith('.md'))),
}
writeFileSync(resolve(root, 'dist/meta.json'), JSON.stringify(meta))
console.log(`meta.json: ${Object.keys(meta.sources).length} sources, ${Object.keys(meta.docs).length} docs`)
