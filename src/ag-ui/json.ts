// JSON helpers for agent events: reading tool arguments that are still arriving, and applying JSON Patch to activity
// content and shared state.

/**
 * Reads JSON that may be cut off part way, such as tool arguments still arriving. Returns the value as far as it goes:
 * open strings, arrays and objects are closed, and a key or value that is only partly there is left out. Returns
 * `undefined` when nothing can be read yet.
 */
export function parsePartialJson(text: string): unknown {
  const source = text.trim()
  if (source === '') return undefined
  try {
    return JSON.parse(source)
  } catch {
    // Read below
  }

  // One pass: what is still open, and where the text can be cut and still be whole once closed
  const open: string[] = []
  const cuts: { at: number; depth: number }[] = []
  let inString = false
  let escaped = false
  for (let i = 0; i < source.length; i++) {
    const c = source[i]
    if (inString) {
      if (escaped) escaped = false
      else if (c === '\\') escaped = true
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') inString = true
    else if (c === '{' || c === '[') {
      open.push(c === '{' ? '}' : ']')
      cuts.push({ at: i + 1, depth: open.length })
    } else if (c === '}' || c === ']') {
      open.pop()
      cuts.push({ at: i + 1, depth: open.length })
    } else if (c === ',') cuts.push({ at: i, depth: open.length })
  }

  const close = (head: string, depth: number) => head + open.slice(0, depth).reverse().join('')
  const attempt = (candidate: string): { ok: boolean; value?: unknown } => {
    try {
      return { ok: true, value: JSON.parse(candidate) }
    } catch {
      return { ok: false }
    }
  }

  // The whole text, with an open string closed and a dangling comma or colon dropped
  let whole = source
  if (inString) whole += '"'
  whole = whole.replace(/[,:]\s*$/, '')
  const full = attempt(close(whole, open.length))
  if (full.ok) return full.value

  // Otherwise the longest piece that ends at a whole value
  for (let k = cuts.length - 1; k >= 0; k--) {
    const cut = cuts[k]!
    const result = attempt(close(source.slice(0, cut.at), cut.depth))
    if (result.ok) return result.value
  }
  return undefined
}

export interface PatchOperation {
  op: 'add' | 'remove' | 'replace' | 'move' | 'copy' | 'test'
  path: string
  value?: unknown
  from?: string
}

const pointer = (path: string): string[] => (path === '' ? [] : path.slice(1).split('/').map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~')))

function getAt(doc: unknown, keys: string[]): unknown {
  let at: unknown = doc
  for (const k of keys) {
    if (at === null || typeof at !== 'object') return undefined
    at = (at as Record<string, unknown>)[k]
  }
  return at
}

/** Returns a copy of `doc` with `fn` applied to the parent of `keys`, copying only the objects on the way. */
function update(doc: unknown, keys: string[], fn: (parent: Record<string, unknown> | unknown[], key: string) => void): unknown {
  if (keys.length === 0) return doc
  const copy = (v: unknown) => (Array.isArray(v) ? [...v] : v && typeof v === 'object' ? { ...(v as object) } : {})
  const root = copy(doc) as Record<string, unknown>
  let parent: Record<string, unknown> | unknown[] = root
  for (const k of keys.slice(0, -1)) {
    const child = copy((parent as Record<string, unknown>)[k])
    ;(parent as Record<string, unknown>)[k] = child
    parent = child as Record<string, unknown>
  }
  fn(parent, keys[keys.length - 1]!)
  return root
}

function put(doc: unknown, path: string, value: unknown, insert: boolean): unknown {
  const keys = pointer(path)
  if (keys.length === 0) return value
  return update(doc, keys, (parent, key) => {
    if (Array.isArray(parent)) {
      const i = key === '-' ? parent.length : Number(key)
      if (insert) parent.splice(i, 0, value)
      else parent[i] = value
    } else parent[key] = value
  })
}

function drop(doc: unknown, path: string): unknown {
  const keys = pointer(path)
  return update(doc, keys, (parent, key) => {
    if (Array.isArray(parent)) parent.splice(Number(key), 1)
    else delete parent[key]
  })
}

/** Applies JSON Patch operations (RFC 6902) to a copy of `doc`. A failed `test` leaves the document as it was. */
export function applyPatch<T>(doc: T, operations: readonly PatchOperation[]): T {
  let out: unknown = doc
  for (const o of operations) {
    switch (o.op) {
      case 'add':
        out = put(out, o.path, o.value, true)
        break
      case 'replace':
        out = put(out, o.path, o.value, false)
        break
      case 'remove':
        out = drop(out, o.path)
        break
      case 'copy':
        out = put(out, o.path, structuredClone(getAt(out, pointer(o.from ?? ''))), true)
        break
      case 'move': {
        const value = getAt(out, pointer(o.from ?? ''))
        out = put(drop(out, o.from ?? ''), o.path, value, true)
        break
      }
      case 'test':
        if (JSON.stringify(getAt(out, pointer(o.path))) !== JSON.stringify(o.value)) return doc
        break
    }
  }
  return out as T
}
