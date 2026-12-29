import { describe, expect, it as base } from 'vitest'
import { contrast, css, hex } from '../plugins/stylesheet'

/** `tokens`: the status colours used as text; `values(name, value)`: each such value one of them has, in order */
const it = base.extend('tokens', [...new Set([...css.matchAll(/(--[a-z]+-t):/g)].map(([, name = '']) => name))]).extend(
  'values',
  () =>
    (name: string, value: string): string[] =>
      [...css.matchAll(new RegExp(`${name}:\\s*(${value});`, 'gi'))].map(([, found = '']) => found.trim()),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('status colours used as text', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are defined for dark and for both ways of getting light mode', ({ tokens, values }) => {
    expect(tokens).toContain('--red-t')
    for (const name of tokens) {
      const defined = values(name, '[^;]+')
      expect(defined.length, name).toBe(3)
      expect(defined[1], `${name} in both light blocks`).toBe(defined[2])
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reach 4.5:1 on the light surfaces', ({ tokens, values }) => {
    for (const name of tokens) {
      const colour = values(name, '#[0-9a-f]{6}')[1] ?? ''
      for (const ground of ['#ffffff', '#f2f2f7', '#f7f7fa'])
        expect(contrast(hex(colour), hex(ground)), `${name} on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
