import { describe, expect, it } from 'vitest'
import { emojiStill } from '../../../../tooling/emoji/steps/emojiStill'
import { LEAF_EMOJI } from '../../../plugins/builders/leafEmoji'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the still of an emoji', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looks as the emoji does at one moment of its film', () => {
    const start = emojiStill(LEAF_EMOJI, 0)
    expect(start).toContain('<path d="M0 0h10v20Z" fill="#336600"/>')
    expect(start).toContain('<path d="M1 1Z" fill="#ffffff"/>')
    expect(start, 'what cannot be seen is left out').not.toContain('M3 3Z')
    expect(start, 'and so is what only that used').not.toContain('leaf-dew')
    expect(start).toContain('fill="url(#leaf-light)"')

    const quarter = emojiStill(LEAF_EMOJI, 0.25)
    expect(quarter, 'half of the way from one outline to the other').toContain('d="M0 0h20v30Z"')
    expect(quarter).toContain('transform="translate(50 90)rotate(10)translate(-50 -90)"')
    expect(emojiStill(LEAF_EMOJI, 0.5), 'a step is taken whole').toContain('<g opacity="1" transform="translate(5 7)">')
    expect(start + quarter, 'nothing of the film is left').not.toMatch(/<style|class=|animation|var\(/)
  })
})
