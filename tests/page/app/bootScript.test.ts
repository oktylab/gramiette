import vm from 'node:vm'
import { expect, it } from 'vitest'
import { BOOT_SCRIPT } from '@/page/app/bootScript'
import { applyDisplay } from '@/page/app/display'
import { TEXT_ORDER } from '@/page/app/textSize'
import { stubPage, type StubbedPage } from '../../stubs/page'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs the script as the browser does, in a window that knows only what the phone has stored.
function boot(stored: Record<string, string>, applePx?: number): StubbedPage {
  const page = stubPage({ applePx })
  const { browser } = page
  vm.runInNewContext(BOOT_SCRIPT, {
    window: browser,
    document: browser.document,
    CSS: browser.CSS,
    getComputedStyle: browser.getComputedStyle,
    localStorage: { getItem: (key: string) => stored[key] ?? null },
  })
  return page
}

const looksOf = ({ attributes, style, classes }: StubbedPage): object => ({
  ...Object.fromEntries(attributes),
  ...Object.fromEntries(style),
  classes: [...classes],
})

it('sets theme, accent, text size and motion as this device remembers them', () => {
  const stored = { 'app-theme': 'dark', 'app-accent': 'orchid', 'app-display': '{"motion":"less","text":"smallest"}' }
  expect(looksOf(boot(stored))).toEqual({
    'data-theme': 'dark',
    'data-accent': 'orchid',
    'font-size': '82%',
    '--text-k': '0.82',
    classes: ['reduce-motion'],
  })
})

it.each([
  ['nothing', {}],
  ['what is the default', { 'app-theme': 'system', 'app-accent': 'ink', 'app-display': '{"motion":"system"}' }],
  ['what no version wrote', { 'app-theme': 'sepia', 'app-accent': 'x" onload="y', 'app-display': '{"text":"tiny"}' }],
  ['what is broken', { 'app-display': '{"text":"lar' }],
  ['null', { 'app-display': 'null' }],
])('changes nothing for a device that remembers %s', (_what, stored) => {
  expect(looksOf(boot(stored))).toEqual({ classes: [] })
})

it.each(TEXT_ORDER)('ends with the same page as applyDisplay for "%s", on an iPhone too', (text) => {
  for (const applePx of [undefined, 14, 22]) {
    const later = stubPage({ applePx })
    applyDisplay({ text, motion: 'system' }, later.browser)
    const booted = boot({ 'app-display': JSON.stringify({ text }) }, applePx)
    expect(booted.style.get('font-size')).toBe(later.style.get('font-size'))
  }
})
