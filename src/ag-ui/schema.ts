// A small JSON Schema checker for tool arguments: the parts of JSON Schema that tool parameters use (type, properties,
// required, items, enum, minimum, maximum, minItems, maxItems).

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
}

const typeOf = (v: unknown): string => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)

function fits(type: string, v: unknown): boolean {
  const t = typeOf(v)
  if (type === 'integer') return t === 'number' && Number.isInteger(v)
  return t === type
}

/**
 * The ways `value` does not fit `schema`, as "path: problem" lines; empty when it fits. With `partial`, required
 * fields and minimum counts are not checked, for arguments that are still arriving.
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
