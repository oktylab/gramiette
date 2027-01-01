import { describe, expect, it as base } from 'vitest'
import { putEmoji } from '../../../../tooling/emoji/steps/putEmoji'
import { LEAF_EMOJI } from '../../../plugins/builders/leafEmoji'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('library', {
    emojis: [
      { name: 'twig', file: 'plants/twig.svg', moving: true, words: ['branch'], bytes: 9, rest: 0.4, jumps: true },
    ],
    theme: new Map([
      ['--emoji-tempo', '1'],
      ['--emoji-green', '#00ff00'],
      ['--emoji-green-1', '#003300'],
    ]),
  })
  .extend('fresh', {
    svg: LEAF_EMOJI.replace('#336600', 'var(--emoji-green-1)').replaceAll(/fill:#\w{6}/g, 'fill:var(--emoji-green)'),
    theme: '.emoji {\n  --emoji-green: #00ff00;\n  --emoji-green-1: #336600;\n}\n',
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an emoji put into the library', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the place of the one of its name, under that name and in tones that disturb no other', ({
    library,
    fresh,
  }) => {
    const put = putEmoji({ name: 'twig', ...fresh }, library)
    expect(put.library.emojis).toEqual([
      {
        ...{ name: 'twig', file: 'plants/twig.svg', moving: true, words: ['branch'], seconds: 4 },
        ...{ bytes: put.svg.length, ours: 'changed', original: 'originals/plants/twig.svg' },
      },
    ])
    expect(put.replaced, 'the drawing by Google is kept').toBe('plants/twig.svg')
    expect(put.library.theme.get('--emoji-green-1'), 'the tone the others use stays').toBe('#003300')
    expect(put.library.theme.get('--emoji-green-2')).toBe('#336600')
    expect(put.svg).toContain('.twig-stem { fill: var(--emoji-green-2); animation: twig-stem-grow')
    expect(put.svg).not.toMatch(/\bleaf\b/)
    const resting = putEmoji(
      { name: 'twig', ...fresh, svg: fresh.svg.replace('--loop: 4s;', '--loop: 4s; --rest: 0.2;') },
      library,
    )
    expect(resting.library.emojis[0]?.rest, 'the moment at rest is the one of the new film').toBe(0.2)

    const again = putEmoji({ name: 'twig', ...fresh }, put.library)
    expect(again.replaced, 'ours is not kept when a better one of ours comes').toBeNull()
    expect(again.library).toEqual(put.library)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands beside another when it is new, and is refused when it is not finished', ({ library, fresh }) => {
    const { library: more } = putEmoji({ name: 'leaf', ...fresh, place: 'twig' }, library)
    expect(more.emojis.at(-1)).toMatchObject({ file: 'plants/leaf.svg', ours: 'changed', from: 'twig' })
    const own = putEmoji({ name: 'leaf', ...fresh, place: 'plants' }, library).library.emojis.at(-1)
    expect(own).toMatchObject({ file: 'plants/leaf.svg', ours: 'added' })
    expect(() => putEmoji({ name: 'leaf', ...fresh }, library)).toThrow('The library has no emoji leaf.')
    expect(() => putEmoji({ name: 'twig', ...fresh, svg: LEAF_EMOJI }, library)).toThrow('twig has colours of its own.')
    expect(() => putEmoji({ name: 'twig', ...fresh, svg: '<svg/>' }, library)).toThrow('twig is no finished emoji.')
  })
})
