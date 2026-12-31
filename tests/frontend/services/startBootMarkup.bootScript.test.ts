import vm from 'node:vm'
import { describe, expect, it as base } from 'vitest'
import { applyDisplay } from '@/frontend/services/look/lookDisplay'
import { LOOK_TEXT_SIZE } from '@/frontend/config/look/look'
import { bootScript } from '@/frontend/services/startBootMarkup'
import { type StubbedPage, stubPage } from '../../plugins/stubs/page'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('boot', () => (stored: Record<string, string>, applePx?: number): StubbedPage => {
    const page = stubPage({ applePx })
    const { browser } = page
    vm.runInNewContext(bootScript(), {
      window: browser,
      document: browser.document,
      CSS: browser.CSS,
      getComputedStyle: browser.getComputedStyle,
      localStorage: { getItem: (key: string) => stored[key] ?? null },
    })
    return page
  })
  .extend('looksOf', () => ({ attributes, style, classes }: StubbedPage): object => ({
    ...Object.fromEntries(attributes),
    ...Object.fromEntries(style),
    classes: [...classes],
  }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('bootScript', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sets theme, accent, text size and motion as this device remembers them', ({ boot, looksOf }) => {
    const stored = { 'app-theme': 'dark', 'app-accent': 'ink', 'app-display': '{"motion":"less","text":"smallest"}' }
    expect(looksOf(boot(stored))).toEqual({
      'data-theme': 'dark',
      'data-accent': 'ink',
      'font-size': '82%',
      '--text-k': '0.82',
      classes: ['reduce-motion'],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, Record<string, string>]>([
    ['nothing', {}],
    ['what is the default', { 'app-theme': 'system', 'app-accent': 'yellow', 'app-display': '{"motion":"system"}' }],
    ['what no version wrote', { 'app-theme': 'sepia', 'app-accent': 'x" onload="y', 'app-display': '{"text":"tiny"}' }],
    ['what is broken', { 'app-display': '{"text":"lar' }],
    ['null', { 'app-display': 'null' }],
  ])('changes nothing for a device that remembers %s', ([, stored], { boot, looksOf }) => {
    expect(looksOf(boot(stored))).toEqual({ 'data-theme': 'dark', classes: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(LOOK_TEXT_SIZE.order)(
    'ends with the same page as applyDisplay for "%s", on an iPhone too',
    (text, { boot }) => {
      for (const applePx of [undefined, 14, 22]) {
        const later = stubPage({ applePx })
        applyDisplay({ text, motion: 'system' }, later.browser)
        const booted = boot({ 'app-display': JSON.stringify({ text }) }, applePx)
        expect(booted.style.get('font-size')).toBe(later.style.get('font-size'))
      }
    },
  )
})
