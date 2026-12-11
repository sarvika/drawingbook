import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The library build: one ES module per entry, with React and the other dependencies left as imports. The CSS is built
// separately by scripts/build-css.mjs.
const external = [/^react($|\/)/, /^react-dom($|\/)/, /^@tiptap\//, /^@ag-ui\//, 'cmdk', /^date-fns($|\/)/, 'lucide-react', 'prism-react-renderer', 'sonner']

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: { index: resolve(import.meta.dirname, 'src/index.ts'), 'rich-text': resolve(import.meta.dirname, 'src/rich-text.ts'), 'ag-ui': resolve(import.meta.dirname, 'src/ag-ui.ts') },
      formats: ['es'],
    },
    rollupOptions: { external },
    sourcemap: true,
    emptyOutDir: false,
  },
})
