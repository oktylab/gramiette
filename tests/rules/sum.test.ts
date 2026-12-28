import { describe, expect, it } from 'vitest'
import { isSum, isSumText, readSum } from '@/rules/sum'

describe('sums in amount fields', () => {
  it.each([
    ['145+30', 175],
    ['500-320', 180],
    ['1/2', 0.5],
    ['1,5', 1.5],
    ['.5', 0.5],
    ['2+3×4', 14],
    ['(2+3)*4', 20],
    ['100 ÷ 8', 12.5],
    ['10−4−3', 3],
    ['1½', 1.5],
    ['2×½', 1],
    ['0,1+0,2', 0.3],
    ['2(3+4)', 14],
    ['-5+20', 15],
  ])('%s = %d', (text, value) => expect(readSum(text)).toBe(value))
  it('counts what is there while typing', () => {
    expect(readSum('145+')).toBe(145)
    expect(readSum('2×(3+4')).toBe(14)
    expect(readSum('12.')).toBe(12)
    expect(readSum('')).toBeNull()
    expect(readSum('+')).toBeNull()
  })

  it('refuses what is not a sum', () => {
    for (const s of ['5/0', '1..2', ')3', '3)', 'alert(1)', '1+*2']) expect(readSum(s), s).toBeNull()
    expect(isSumText('12a')).toBe(false)
    expect(isSumText('12,5 + 3')).toBe(true)
    expect(isSum('150')).toBe(false)
    expect(isSum('150-20')).toBe(true)
  })

  it('refuses a pasted pile of brackets instead of running out of stack', () => {
    expect(readSum('('.repeat(3000) + '1')).toBeNull()
    expect(isSumText('('.repeat(3000))).toBe(false)
    expect(readSum('('.repeat(79) + '1')).toBe(1)
  })
})
