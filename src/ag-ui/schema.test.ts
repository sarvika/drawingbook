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
})
