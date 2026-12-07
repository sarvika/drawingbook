// A small JSON Schema checker for tool arguments: the parts of JSON Schema that tool parameters use (type, properties,
// required, items, enum, minimum, maximum, minItems, maxItems, minLength, maxLength, pattern).

export interface JsonSchema {
  type?: 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean' | 'null' | readonly ('object' | 'array' | 'string' | 'number' | 'integer' | 'boolean' | 'null')[]
  description?: string
  properties?: Record<string, JsonSchema>
  required?: readonly string[]
  additionalProperties?: boolean
  items?: JsonSchema
  enum?: readonly unknown[]
  minimum?: number
  maximum?: number
  minItems?: number
  maxItems?: number
  minLength?: number
  maxLength?: number
  /** A regular expression the whole string must match. */
  pattern?: string
}

const typeOf = (v: unknown): string => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)

function fits(type: string, v: unknown): boolean {
  const t = typeOf(v)
  if (type === 'integer') return t === 'number' && Number.isInteger(v)
  return t === type
}

/** Tests a pattern; a pattern that is not a valid expression lets every value through. */
function matches(pattern: string, value: string): boolean {
  try {
    return new RegExp(pattern, 'u').test(value)
  } catch {
    return true
  }
}

/**
 * The ways `value` does not fit `schema`, as "path: problem" lines; empty when it fits. With `partial`, required
 * fields, minimum counts and lengths, and patterns are not checked, for arguments that are still arriving.
 */
export function checkSchema(schema: JsonSchema, value: unknown, partial = false, path = 'arguments'): string[] {
  const errors: string[] = []
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type]
    if (!types.some((t) => fits(t, value))) return [`${path}: expected ${types.join(' or ')}, got ${typeOf(value)}`]
  }
  if (schema.enum && !schema.enum.some((e) => e === value)) errors.push(`${path}: expected one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`)
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`)
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path}: above ${schema.maximum}`)
  }
  if (typeof value === 'string') {
    if (!partial && schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength} characters`)
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength} characters`)
    if (!partial && schema.pattern !== undefined && !matches(schema.pattern, value)) errors.push(`${path}: does not match ${schema.pattern}`)
  }
  if (Array.isArray(value)) {
    if (!partial && schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path}: needs at least ${schema.minItems} items`)
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path}: at most ${schema.maxItems} items`)
    if (schema.items) value.forEach((v, i) => errors.push(...checkSchema(schema.items!, v, partial, `${path}[${i}]`)))
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    if (!partial) for (const key of schema.required ?? []) if (obj[key] === undefined) errors.push(`${path}.${key}: missing`)
    for (const [key, sub] of Object.entries(schema.properties ?? {})) if (obj[key] !== undefined) errors.push(...checkSchema(sub, obj[key], partial, `${path}.${key}`))
    if (schema.additionalProperties === false) for (const key of Object.keys(obj)) if (!schema.properties?.[key]) errors.push(`${path}.${key}: not allowed`)
  }
  return errors
}
