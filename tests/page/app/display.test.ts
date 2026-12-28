import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyDisplay, DISPLAY, type Display } from '@/page/app/display'
import { StoredValue } from '@/page/storage/StoredValue'
import { stubLocalStorage } from '../../stubs/localStorage'
import { stubPage } from '../../stubs/page'

afterEach(() => vi.unstubAllGlobals())

const PHONE: Display = { text: 'default', motion: 'system' }

describe('what this device remembers', () => {
  function read(stored: string): Display {
    stubLocalStorage().set('app-display', stored)
    return new StoredValue('app-display', DISPLAY).get()
  }

  it.each([
    [
      { text: 'larger', motion: 'less' },
      { text: 'larger', motion: 'less' },
    ],
    [{ motion: 'less' }, { ...PHONE, motion: 'less' }],
    // one part from a version that does not exist yet costs only itself
    [
      { text: 'gigantic', motion: 'less' },
      { ...PHONE, motion: 'less' },
    ],
    [
      { text: 'smallest', motion: 'more' },
      { ...PHONE, text: 'smallest' },
    ],
    [{ text: 'toString' }, PHONE],
    [{ text: 1.4, motion: null }, PHONE],
    ['larger', PHONE],
    [null, PHONE],
  ])('%j is read as %j', (stored, display) => {
    expect(read(JSON.stringify(stored))).toEqual(display)
  })

  it.each(['', '{"text":'])('is nothing when it cannot be read: "%s"', (stored) => {
    expect(read(stored)).toEqual(PHONE)
  })
})

describe('the text size on the page', () => {
  it('is a font size of the root, and a number for what is drawn in px', () => {
    const { browser, style } = stubPage()
    applyDisplay({ ...PHONE, text: 'smallest' }, browser)
    expect(Object.fromEntries(style)).toEqual({ 'font-size': '82%', '--text-k': '0.82' })
  })

  it('goes away again at the default, but for a phone with a size of its own', () => {
    const [plain, iphone] = [stubPage(), stubPage({ applePx: 21 })]
    for (const { browser } of [plain, iphone]) {
      applyDisplay({ ...PHONE, text: 'larger' }, browser)
      applyDisplay(PHONE, browser)
    }
    expect(plain.style.has('font-size')).toBe(false)
    expect(iphone.style.get('font-size')).toBe('124%')
  })
})
