import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it as base } from 'vitest'
import { applyDisplay } from '@/frontend/services/look/lookDisplay'
import { bootCss, bootMarkup, bootScript } from '@/frontend/services/startBootMarkup'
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
  .extend('launch', () => readFileSync('mobile/android/app/src/main/res/drawable/splash_icon.xml', 'utf8'))
  .extend(
    'numbers',
    () =>
      (text: string, pattern: RegExp): number[] =>
        (pattern.exec(text) ?? []).slice(1).map(Number),
  )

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
  it.for(['smallest', 'small', 'default', 'large', 'larger', 'largest'] as const)(
    'ends with the same page as applyDisplay for "%s", on an iPhone too',
    (text, { boot }) => {
      for (const applePx of [undefined, 14, 22]) {
        const later = stubPage({ applePx })
        applyDisplay({ text, motion: 'system' }, later.browser)
        const booted = boot({ 'app-display': JSON.stringify({ text }) }, applePx)
        expect
          .soft(booted.style.get('font-size'), `${applePx ?? 'no'} px of the phone`)
          .toBe(later.style.get('font-size'))
      }
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('bootScreen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the mark, without a bar and without words', () => {
    expect(
      bootMarkup()
        .replace(/<style>.*<\/style>/s, '')
        .replace(/<[^>]*>/g, ''),
    ).toBe('')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves without a script, in a loop that ends as it begins, and stands still with less motion', () => {
    expect(bootMarkup()).not.toContain('<script')
    expect(bootMarkup().match(/linear infinite/g)?.length).toBeGreaterThan(0)
    const pose = (at: string): string[] =>
      [...bootMarkup().matchAll(/@keyframes [\w-]+\{((?:[^{}]*\{[^{}]*\})*)\}/g)]
        .map(([, moves = '']) => new RegExp(`(?:^|[},])${at}%[^{]*\\{([^}]*)`).exec(moves)?.[1] ?? 'nothing')
        .filter((is) => !is.endsWith('opacity:0'))
        .toSorted()
    expect(pose('100')).toEqual(pose('0'))
    expect(bootCss()).toContain('.reduce-motion .mark *{animation:none!important}')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe("bootScreen, Android's launch screen before it", () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the mark in the same size', ({ launch, numbers }) => {
    const [scale] = numbers(launch, /scaleX="([\d.]+)"/)
    expect(numbers(bootMarkup(), /--mark:(\d+)px/)).toEqual([232 * (scale ?? 0)])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no bar either', ({ launch }) => {
    expect(launch.match(/<path /g)).toHaveLength(4)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes over into a page that has the whole screen from the start', () => {
    expect(readFileSync('mobile/capacitor.config.json', 'utf8')).toContain('"initialViewportFitValueHint": "cover"')
  })
})
