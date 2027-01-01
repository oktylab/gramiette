import { describe, expect, it as base } from 'vitest'
import { contrast, contrastIn, LOOKS, type Look, THEMES } from '../../plugins/stylesheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'ratio',
    () =>
      (look: Look, name: string, on: string): number =>
        contrastIn(look)(`--color-${name}`, `--color-${on}`),
  )
  .extend('read', {
    page: ['label', 'label-2', 'label-3', 'danger', 'protein-text', 'carbs-text', 'fat-text'],
    card: ['label', 'label-2', 'label-3', 'danger', 'protein-text', 'carbs-text', 'fat-text'],
    layer: ['label', 'label-2', 'label-3', 'danger', 'protein-text', 'carbs-text', 'fat-text'],
    field: ['label', 'label-2', 'label-3', 'protein-text', 'carbs-text', 'fat-text'],
    soft: ['label', 'label-2', 'label-3'],
    'card-2': ['label', 'label-2'],
    float: ['label', 'label-2'],
    danger: ['on-danger'],
  })
  .extend('seen', {
    page: ['edge', 'protein', 'carbs', 'fat'],
    layer: ['edge', 'protein', 'carbs', 'fat'],
    field: ['protein', 'carbs', 'fat'],
    soft: ['edge'],
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what is read and seen, in every theme and colour of the app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows a pale text: #777 on white is just too pale, #767676 is not', () => {
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
    expect(contrast('rgba(0, 0, 0, 0.5)', '#ffffff')).toBeCloseTo(3.95, 2)
    expect(contrast('oklch(1 calc(0 * 2) 0)', '#000000')).toBeCloseTo(21, 2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(THEMES.flatMap((theme) => [false, true].map((hasMoreContrast) => ({ theme, hasMoreContrast }))))(
    'words reach 4.5:1 on their ground, signs and borders 3:1: %j',
    (look, { ratio, read, seen }) => {
      const pale = (pairs: Record<string, string[]>, least: number): string[] =>
        Object.entries(pairs).flatMap(([on, names]) =>
          names.flatMap((name) => {
            const reached = ratio(look, name, on)
            return reached < least ? [`${name} on ${on}: ${reached.toFixed(2)}, and it needs ${least}`] : []
          }),
        )
      expect([...pale(read, 4.5), ...pale(seen, 3)]).toEqual([])
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(LOOKS)(
    'words on the filled button and in the colour reach 4.5:1, a line 3:1: %s, %s',
    ([theme, accent], { ratio }) => {
      expect(ratio({ theme, accent }, 'on-accent', 'accent'), 'on the button').toBeGreaterThanOrEqual(4.5)
      expect(ratio({ theme, accent }, 'accent-text', 'page'), 'words').toBeGreaterThanOrEqual(4.5)
      expect(ratio({ theme, accent }, 'accent-line', 'page'), 'lines').toBeGreaterThanOrEqual(3)
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('shared component rules', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(LOOKS)('a press can be seen on every surface: %s, %s', ([theme, accent], { ratio }) => {
    for (const surface of ['page', 'card', 'card-2', 'card-3'])
      expect(ratio({ theme, accent }, 'press', surface), surface).toBeGreaterThanOrEqual(1.2)
    expect(ratio({ theme, accent }, 'press-on', 'accent'), 'filled').toBeGreaterThanOrEqual(1.2)
  })
})
