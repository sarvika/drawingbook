import { describe, expect, it } from 'vitest'
import { defaultCatalog, showTable } from './catalog'
import { checkSchema } from './schema'

describe('checkSchema', () => {
  it('accepts arguments that fit', () => {
    expect(checkSchema(showTable.parameters, { columns: [{ label: 'Order' }, { label: 'Total', align: 'right' }], rows: [['1042', '$1,240']] })).toEqual([])
  })

  it('names what does not fit', () => {
    expect(checkSchema(showTable.parameters, { columns: [{ label: 'Order', align: 'center' }] })).toEqual([
      'arguments.rows: missing',
      'arguments.columns[0].align: expected one of "left", "right"',
    ])
    expect(checkSchema({ type: 'integer' }, 1.5)).toEqual(['arguments: expected integer, got number'])
  })

  it('skips required fields and minimum counts for partial arguments', () => {
    expect(checkSchema(showTable.parameters, { columns: [] }, true)).toEqual([])
  })

  it('has a valid object schema for every catalog tool', () => {
    for (const entry of defaultCatalog) {
      expect(entry.parameters.type).toBe('object')
      expect(entry.description.length).toBeGreaterThan(20)
      expect(entry.name).toMatch(/^[a-z_]+$/)
    }
  })

  it('has an example that fits the schema for every catalog tool', () => {
    for (const entry of defaultCatalog) {
      expect(entry.example, entry.name).toBeDefined()
      expect(checkSchema(entry.parameters, entry.example), entry.name).toEqual([])
    }
  })

  it('names each catalog tool once', () => {
    const names = defaultCatalog.map((e) => e.name)
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('checkSchema strings', () => {
  it('checks lengths and patterns', () => {
    const schema = { type: 'string', minLength: 2, maxLength: 4, pattern: '^#[0-9a-f]+$' } as const
    expect(checkSchema(schema, '#ab')).toEqual([])
    expect(checkSchema(schema, '#')).toEqual(['arguments: shorter than 2 characters', 'arguments: does not match ^#[0-9a-f]+$'])
    expect(checkSchema(schema, '#abcd')).toEqual(['arguments: longer than 4 characters'])
    expect(checkSchema(schema, 'ab')).toEqual(['arguments: does not match ^#[0-9a-f]+$'])
  })

  it('leaves the minimum length and the pattern of a partial string alone', () => {
    expect(checkSchema({ type: 'string', minLength: 3, pattern: '^#[0-9a-f]{6}$' }, '#a', true)).toEqual([])
  })
})
