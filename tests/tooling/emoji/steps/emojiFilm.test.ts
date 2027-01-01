import { describe, expect, it } from 'vitest'
import { emojiFilm } from '../../../../tooling/emoji/steps/emojiFilm'
import { LEAF_EMOJI } from '../../../plugins/builders/leafEmoji'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the film of an emoji', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves once, for three seconds at most, and begins and ends as its still', () => {
    const film = emojiFilm(LEAF_EMOJI, { seconds: 4, rest: 0.25 })
    expect(film).toContain('leaf-stem-grow 3s linear')
    expect(film).toContain('animation-delay: -0.75s; animation-fill-mode: both; animation-iteration-count: 1.25')
    expect(film, 'nothing is left that only a page could fill in').not.toMatch(/var\(|calc\(|infinite/)
    expect(emojiFilm(LEAF_EMOJI, { seconds: 2, rest: 0 }), 'a short one keeps its time').toContain(
      'leaf-stem-grow 2s linear',
    )
  })
})
