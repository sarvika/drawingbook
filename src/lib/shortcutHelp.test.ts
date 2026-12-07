import { describe, expect, it } from 'vitest'
import { inField } from './shortcutHelp'

const element = (html: string): Element => {
  const host = document.createElement('div')
  host.innerHTML = html
  return host.firstElementChild!
}

describe('inField', () => {
  it('leaves page shortcuts to a closed menu button, where focus returns after Escape', () => {
    expect(inField(element('<button aria-haspopup="dialog" aria-expanded="false">Filter</button>'))).toBe(false)
    expect(inField(element('<button aria-haspopup="menu">Sort</button>'))).toBe(false)
  })

  it('keeps keys for a menu button whose menu is open', () => {
    expect(inField(element('<button aria-haspopup="listbox" aria-expanded="true">Columns</button>'))).toBe(true)
  })

  it('keeps keys for fields, menus and dialogs', () => {
    expect(inField(element('<input>'))).toBe(true)
    expect(inField(element('<div role="listbox"><button>A</button></div>').firstElementChild)).toBe(true)
    expect(inField(element('<div role="menu"><button>A</button></div>').firstElementChild)).toBe(true)
    expect(inField(element('<div role="dialog"><button>A</button></div>').firstElementChild)).toBe(true)
  })

  it('leaves page shortcuts to plain buttons', () => {
    expect(inField(element('<button>Save</button>'))).toBe(false)
  })
})
