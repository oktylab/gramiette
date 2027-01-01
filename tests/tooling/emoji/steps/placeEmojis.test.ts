import { describe, expect, it } from 'vitest'
import { emojiLibrary } from '../../../../tooling/emoji/readers/emojiLibrary'
import { readyEmoji, shownEmojis } from '../../../../tooling/emoji/steps/placeEmojis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the emoji of the app', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have a still and a film each, with nothing left for a page to fill in', () => {
    const library = emojiLibrary()
    const shown = shownEmojis(library)
    const files = shown.map(({ file }) => file)
    expect(files).toContain('apple.svg')
    expect(files).toContain('apple.film.svg')
    const moving = shown.filter(({ isMoving }) => isMoving).map(({ file }) => file)
    expect(moving).toContain('apple.film.svg')
    expect(
      files.filter((file) => file.includes('.film.') && !moving.includes(file)),
      'these have none',
    ).toEqual([])
    expect(new Set(files).size, 'no file is written twice').toBe(files.length)
    for (const one of shown) {
      const svg = readyEmoji(one, library)
      expect.soft(svg, one.file).not.toMatch(/var\(|oklch|infinite|NaN/)
      expect.soft(/<style|animation/.test(svg), one.file).toBe(one.isMoving)
    }
  })
})
