import { describe, expect, it } from 'vitest'
import { toneOf } from '../../../../tooling/emoji/steps/tone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a tone of the emoji', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is worked out as a browser does', () => {
    const theme = new Map([
      ['--emoji-red', '#ff0000'],
      ['--emoji-red-1', 'oklch(from var(--emoji-red) calc(l + 0) calc(c * 0) calc(h + 0))'],
      ['--emoji-red-2', 'oklch(from var(--emoji-red) calc(l - 0.2) calc(c * 0.5) calc(h + 120))'],
    ])
    expect(toneOf('--emoji-red', theme)).toBe('#ff0000')
    expect(toneOf('--emoji-red-1', theme), 'red without its colour is the grey as light as it').toBe('#888888')
    expect(toneOf('--emoji-red-2', theme)).toBe('#006123')
    expect(() => toneOf('--emoji-blue', theme)).toThrow('The theme of the emoji has no --emoji-blue.')
  })
})
