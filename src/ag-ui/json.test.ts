import { describe, expect, it } from 'vitest'
import { applyPatch, parsePartialJson } from './json'

describe('parsePartialJson', () => {
  it('reads whole JSON', () => {
    expect(parsePartialJson('{"a":[1,2]}')).toEqual({ a: [1, 2] })
  })

  it('closes open strings, arrays and objects', () => {
    expect(parsePartialJson('{"title":"Revenue by reg')).toEqual({ title: 'Revenue by reg' })
    expect(parsePartialJson('{"items":[{"name":"North","value":12},{"name":"So')).toEqual({ items: [{ name: 'North', value: 12 }, { name: 'So' }] })
  })

  it('leaves out a key or value that is only partly there', () => {
    expect(parsePartialJson('{"a":1,"b":tru')).toEqual({ a: 1 })
    expect(parsePartialJson('{"a":1,"b"')).toEqual({ a: 1 })
    expect(parsePartialJson('{"a":1,"b":')).toEqual({ a: 1 })
    expect(parsePartialJson('{"a":1.')).toEqual({})
  })

  it('returns undefined for nothing yet', () => {
    expect(parsePartialJson('')).toBeUndefined()
    expect(parsePartialJson('  ')).toBeUndefined()
  })

  it('keeps escaped quotes inside strings', () => {
    expect(parsePartialJson('{"q":"say \\"hi')).toEqual({ q: 'say "hi' })
  })
})

describe('applyPatch', () => {
  it('adds, replaces and removes without changing the original', () => {
    const doc = { steps: [{ label: 'Read', status: 'running' }] }
    const next = applyPatch(doc, [
      { op: 'replace', path: '/steps/0/status', value: 'done' },
      { op: 'add', path: '/steps/-', value: { label: 'Save', status: 'running' } },
      { op: 'add', path: '/title', value: 'Import' },
    ])
    expect(next).toEqual({ title: 'Import', steps: [{ label: 'Read', status: 'done' }, { label: 'Save', status: 'running' }] })
    expect(doc.steps[0]!.status).toBe('running')
    expect(applyPatch(next, [{ op: 'remove', path: '/steps/0' }]).steps).toEqual([{ label: 'Save', status: 'running' }])
  })

  it('moves and copies, and stops at a failed test', () => {
    expect(applyPatch({ a: 1 }, [{ op: 'move', from: '/a', path: '/b' }])).toEqual({ b: 1 })
    expect(applyPatch({ a: [1] }, [{ op: 'copy', from: '/a', path: '/b' }])).toEqual({ a: [1], b: [1] })
    expect(applyPatch({ a: 1 }, [{ op: 'test', path: '/a', value: 2 }, { op: 'remove', path: '/a' }])).toEqual({ a: 1 })
  })
})
