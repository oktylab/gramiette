import { describe, expect, it } from 'vitest'
import { ACCENT_IDS, accentId, ACCENTS } from '@/config/accent'
import { contrast, css, dark, hex, light, lightAuto, over, token } from '../plugins/stylesheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('accentId, an accent from the profile', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each(ACCENT_IDS)('%s is one', (id) => expect(accentId(id)).toBe(id))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // it ends up in an attribute of the page
  it.each([[undefined], [null], ['Iris'], ['#48408b'], ['iris"] { } '], [2], [['iris']]])(
    '%j is none, and gives the first one',
    (stored) => {
      expect(accentId(stored)).toBe('ink')
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// WCAG AA: 4.5 for text, 3 for large text, which stands for the moment a button is pressed.
describe.each(
  ACCENT_IDS.flatMap((id) => [
    { id, theme: 'dark', page: dark, ...ACCENTS[id].dark },
    { id, theme: 'light', page: light, ...ACCENTS[id].light },
  ]),
)('$id on a $theme page', ({ page, fill, pressed, onFill, words }) => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be read on its fill', () => {
    expect(contrast(hex(onFill), hex(fill))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(hex(onFill), hex(pressed))).toBeGreaterThanOrEqual(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each(['--bg', '--surface', '--bg-el'])('can be read as words on %s, also under a wash of the accent', (name) => {
    const ground = hex(token(page, name))
    expect(contrast(hex(words), ground)).toBeGreaterThanOrEqual(4.5)
    // 16 % of the fill lie under the words of a tinted button
    expect(contrast(hex(words), over(hex(fill), ground, 0.16))).toBeGreaterThanOrEqual(4.5)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the stylesheet and the list of accents', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    // dark, then light, each as fill, pressed, on the fill and words
    ['ink', '#f4f4f5 #d2d2d6 #0b0b0c #f4f4f5', '#0f0f10 #34343a #ffffff #0f0f10'],
    ['iris', '#bebdf7 #a5a4e0 #0b0b0c #cbcaf9', '#48408b #393272 #ffffff #48408b'],
    ['orchid', '#eb9dbb #d088a5 #0b0b0c #f0b3ca', '#7c3b77 #632e5f #ffffff #7c3b77'],
  ] as const)('the list has the colours of %s', (id, onDark, onLight) => {
    const { dark: night, light: day } = ACCENTS[id]
    expect([night.fill, night.pressed, night.onFill, night.words]).toEqual(onDark.split(' '))
    expect([day.fill, day.pressed, day.onFill, day.words]).toEqual(onLight.split(' '))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['dark', dark, '#f4f4f5 #d2d2d6 #0b0b0c #f4f4f5'],
    ['light', light, '#0f0f10 #34343a #ffffff #0f0f10'],
    ['light because the phone is', lightAuto, '#0f0f10 #34343a #ffffff #0f0f10'],
  ])('the stylesheet has the first accent where the page is %s', (_, block, colours) => {
    const names = ['--acc', '--acc-2', '--on-acc', '--acc-ink']
    expect(names.map((name) => token(block, name))).toEqual(colours.split(' '))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the stylesheet has the same colours for the others, in each of the three cases', () => {
    expect(ACCENT_IDS).toEqual(['ink', 'iris', 'orchid'])
    const automatic = ':root:not([data-theme="dark"]):not([data-theme="light"])'
    const irisLight = '{--acc:#48408b;--acc-2:#393272;--on-acc:#ffffff;--acc-ink:#48408b;}'
    const orchidLight = '{--acc:#7c3b77;--acc-2:#632e5f;--on-acc:#ffffff;--acc-ink:#7c3b77;}'
    const [, block = ''] = /\/\* accents:start.*?\*\/(.*?)\/\* accents:end \*\//s.exec(css) ?? []
    expect(block.replace(/\s+/g, '').replaceAll("'", '"')).toBe(
      [
        ':root[data-accent="iris"]{--acc:#bebdf7;--acc-2:#a5a4e0;--on-acc:#0b0b0c;--acc-ink:#cbcaf9;}',
        ':root[data-accent="orchid"]{--acc:#eb9dbb;--acc-2:#d088a5;--on-acc:#0b0b0c;--acc-ink:#f0b3ca;}',
        `:root[data-theme="light"][data-accent="iris"]${irisLight}`,
        `:root[data-theme="light"][data-accent="orchid"]${orchidLight}`,
        '@media(prefers-color-scheme:light){',
        `${automatic}[data-accent="iris"]${irisLight}`,
        `${automatic}[data-accent="orchid"]${orchidLight}`,
        '}',
      ].join(''),
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes words in the shade for words, which the fill is too weak for', () => {
    expect(css).not.toMatch(/[ ;{]color: var\(--acc\)/)
  })
})
