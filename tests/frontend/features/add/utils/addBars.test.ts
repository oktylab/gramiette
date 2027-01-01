import { describe, expect } from 'vitest'
import { addBars } from '@/frontend/features/add/utils/addBars'
import { it as base } from '../../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('strips', () => (...paths: string[]): string => {
  const drawn = paths.flatMap((path) => [...path.matchAll(/M(\d+) 0h(\d+)v1h-\2z/g)])
  const black = new Set(drawn.flatMap(([, at, run]) => Array.from({ length: Number(run) }, (_, i) => Number(at) + i)))
  return Array.from({ length: Math.max(...black) + 1 }, (_, i) => (black.has(i) ? '1' : '0')).join('')
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the strips of a barcode', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the strips of a typed code are the ones a till reads', ({ strips }) => {
    const whole = addBars('4006381333931')
    expect(whole.width).toBe(95)
    expect(strips(whole.typed)).toBe(
      [
        '101',
        '0001101 0100111 0101111 0111101 0001001 0110011',
        '01010',
        '1000010 1000010 1000010 1110100 1000010 1100110',
        '101',
      ]
        .join('')
        .replaceAll(' ', ''),
    )
    expect(whole.open, 'nothing is left open').toBe('')

    const short = addBars('96385074', true)
    expect(short.width).toBe(67)
    expect(strips(short.typed)).toBe(
      ['101', '0001011 0101111 0111101 0110111', '01010', '1001110 1110010 1000100 1011100', '101']
        .join('')
        .replaceAll(' ', ''),
    )

    const half = addBars('400638')
    expect(half.width, 'while it is typed it is as wide').toBe(95)
    expect(half.open).not.toBe('')
    expect(strips(half.typed).slice(0, 38), 'and what is typed is black').toBe('10100011010100111010111101111010001001')
    expect(strips(addBars('').typed), 'before that only the edges are').toMatch(/^1010{89}101$/)
  })
})
