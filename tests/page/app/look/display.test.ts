import { describe, expect, it as base } from 'vitest'
import { applyDisplay, DISPLAY, type Display } from '@/page/app/look/display'
import { StoredValue } from '@/page/storage/StoredValue'
import { stubLocalStorage } from '../../../plugins/stubs/localStorage'
import { stubPage } from '../../../plugins/stubs/page'

/** `read(stored)`: what the app makes of a stored text */
const it = base.extend('read', () => (stored: string): Display => {
  stubLocalStorage().set('app-display', stored)
  return new StoredValue('app-display', DISPLAY).get()
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('DISPLAY, what this device remembers', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [
      { text: 'larger', motion: 'less' },
      { text: 'larger', motion: 'less' },
    ],
    [{ motion: 'less' }, { text: 'default', motion: 'less' }],
    // one part from a version that does not exist yet costs only itself
    [
      { text: 'gigantic', motion: 'less' },
      { text: 'default', motion: 'less' },
    ],
    [
      { text: 'smallest', motion: 'more' },
      { text: 'smallest', motion: 'system' },
    ],
    [{ text: 'toString' }, { text: 'default', motion: 'system' }],
    [
      { text: 1.4, motion: null },
      { text: 'default', motion: 'system' },
    ],
    ['larger', { text: 'default', motion: 'system' }],
    [null, { text: 'default', motion: 'system' }],
  ])('%j is read as %j', ([stored, display], { read }) => {
    expect(read(JSON.stringify(stored))).toEqual(display)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['', '{"text":'])('is nothing when it cannot be read: "%s"', (stored, { read }) => {
    expect(read(stored)).toEqual({ text: 'default', motion: 'system' })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('applyDisplay, the text size on the page', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a font size of the root, and a number for what is drawn in px', () => {
    const { browser, style } = stubPage()
    applyDisplay({ text: 'smallest', motion: 'system' }, browser)
    expect(Object.fromEntries(style)).toEqual({ 'font-size': '82%', '--text-k': '0.82' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes away again at the default, but for a phone with a size of its own', () => {
    const [plain, iphone] = [stubPage(), stubPage({ applePx: 21 })]
    for (const { browser } of [plain, iphone]) {
      applyDisplay({ text: 'larger', motion: 'system' }, browser)
      applyDisplay({ text: 'default', motion: 'system' }, browser)
    }
    expect(plain.style.has('font-size')).toBe(false)
    expect(iphone.style.get('font-size')).toBe('124%')
  })
})
