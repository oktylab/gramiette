import { afterEach, describe, expect, it, vi } from 'vitest'
import { ACCENT_IDS, ACCENT_STORAGE_KEY, accentId, ACCENTS, DEFAULT_ACCENT } from '@/config/accent'
import { applyAccent } from '@/page/app/appearance'
import { contrast, css, dark, hex, light, lightAuto, over, token } from '../support/stylesheet'

const OTHERS = ACCENT_IDS.filter((id) => id !== DEFAULT_ACCENT)
const ALL = ACCENT_IDS.flatMap((id) => [
  { id, theme: 'dark', page: dark, ...ACCENTS[id].dark },
  { id, theme: 'light', page: light, ...ACCENTS[id].light },
])
type Shades = (typeof ACCENTS)[typeof DEFAULT_ACCENT]['dark']

describe('an accent from the profile', () => {
  it.each(ACCENT_IDS)('%s is one', (id) => expect(accentId(id)).toBe(id))

  // it ends up in an attribute of the page
  it.each([[undefined], [null], ['Iris'], ['#48408b'], ['iris"] { } '], [2], [['iris']]])(
    '%j is none, and gives the first one',
    (stored) => {
      expect(accentId(stored)).toBe('ink')
    },
  )
})

describe('the page', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('carries the accent as an attribute, the first one as none, and the phone remembers it', () => {
    const page = new Map<string, string>()
    const phone = new Map<string, string>()
    const documentElement = {
      setAttribute: (name: string, value: string) => page.set(name, value),
      removeAttribute: (name: string) => page.delete(name),
    }
    vi.stubGlobal('document', { documentElement })
    vi.stubGlobal('localStorage', { setItem: (key: string, value: string) => phone.set(key, value) })

    applyAccent('orchid')
    expect([page.get('data-accent'), phone.get(ACCENT_STORAGE_KEY)]).toEqual(['orchid', 'orchid'])
    applyAccent('turquoise')
    expect([page.has('data-accent'), phone.get(ACCENT_STORAGE_KEY)]).toEqual([false, 'ink'])
  })
})

// WCAG AA: 4.5 for text, 3 for large text, which stands for the moment a button is pressed.
describe.each(ALL)('$id on a $theme page', ({ page, fill, pressed, onFill, words }) => {
  it('can be read on its fill', () => {
    expect(contrast(hex(onFill), hex(fill))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(hex(onFill), hex(pressed))).toBeGreaterThanOrEqual(3)
  })

  it.each(['--bg', '--surface', '--bg-el'])('can be read as words on %s, also under a wash of the accent', (name) => {
    const ground = hex(token(page, name))
    expect(contrast(hex(words), ground)).toBeGreaterThanOrEqual(4.5)
    // 16 % of the fill lie under the words of a tinted button
    expect(contrast(hex(words), over(hex(fill), ground, 0.16))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the stylesheet', () => {
  it.each([
    ['dark', dark, ACCENTS.ink.dark],
    ['light', light, ACCENTS.ink.light],
    ['light because the phone is', lightAuto, ACCENTS.ink.light],
  ])('has the first accent where the page is %s', (_, block, shades) => {
    const names = ['--acc', '--acc-2', '--on-acc', '--acc-ink']
    expect(names.map((name) => token(block, name))).toEqual([shades.fill, shades.pressed, shades.onFill, shades.words])
  })

  it('has the same colours as here for the others, in each of the three cases', () => {
    const rule = (page: string, id: string, { fill, pressed, onFill, words }: Shades): string =>
      `:root${page}[data-accent="${id}"]{--acc:${fill};--acc-2:${pressed};--on-acc:${onFill};--acc-ink:${words};}`
    const onLight = (page: string): string => OTHERS.map((id) => rule(page, id, ACCENTS[id].light)).join('')
    const automatic = onLight(':not([data-theme="dark"]):not([data-theme="light"])')
    const expected = [
      ...OTHERS.map((id) => rule('', id, ACCENTS[id].dark)),
      onLight('[data-theme="light"]'),
      `@media(prefers-color-scheme:light){${automatic}}`,
    ].join('')
    const [, block = ''] = /\/\* accents:start.*?\*\/(.*?)\/\* accents:end \*\//s.exec(css) ?? []
    expect(block.replace(/\s+/g, '').replaceAll("'", '"')).toBe(expected)
  })

  it('writes words in the shade for words, which the fill is too weak for', () => {
    expect(css).not.toMatch(/[ ;{]color: var\(--acc\)/)
  })
})
