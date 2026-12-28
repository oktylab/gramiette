import { describe, expect, it } from 'vitest'
import { contrast, css, hex } from '../support/stylesheet'

describe('status colours used as text', () => {
  const tokens = [...new Set([...css.matchAll(/(--[a-z]+-t):/g)].map(([, name = '']) => name))]
  const values = (name: string, value: string): string[] =>
    [...css.matchAll(new RegExp(`${name}:\\s*(${value});`, 'gi'))].map(([, found = '']) => found.trim())

  it('are defined for dark and for both ways of getting light mode', () => {
    expect(tokens).toContain('--red-t')
    for (const name of tokens) {
      const defined = values(name, '[^;]+')
      expect(defined.length, name).toBe(3)
      expect(defined[1], `${name} in both light blocks`).toBe(defined[2])
    }
  })

  it('reach 4.5:1 on the light surfaces', () => {
    for (const name of tokens) {
      const colour = values(name, '#[0-9a-f]{6}')[1] ?? ''
      for (const ground of ['#ffffff', '#f2f2f7', '#f7f7fa'])
        expect(contrast(hex(colour), hex(ground)), `${name} on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
