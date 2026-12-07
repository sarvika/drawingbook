// Builds the two style sheets of the package into dist/:
// - styles.css: compiled with Tailwind, for apps without Tailwind (reset, utilities the components use, tokens, base).
// - tailwind.css with tokens.css and base.css: the sources, for apps that build with Tailwind themselves.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const styles = resolve(root, 'src/styles')
const dist = resolve(root, 'dist')
mkdirSync(dist, { recursive: true })

execFileSync('npx', ['@tailwindcss/cli', '-i', resolve(styles, 'styles.css'), '-o', resolve(dist, 'styles.css'), '--minify'], { cwd: root, stdio: 'inherit' })
for (const file of ['tailwind.css', 'tokens.css', 'base.css']) copyFileSync(resolve(styles, file), resolve(dist, file))
