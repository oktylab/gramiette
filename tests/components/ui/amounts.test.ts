import { describe, expect, it } from 'vitest'
import { nextStep } from '@/components/ui/nextStep'
import { writtenAmount } from '@/components/ui/sumField'
import { typedNumber, writtenNumber } from '@/components/ui/typedNumber'

describe('the plus and minus of an amount', () => {
  it.each([
    [170, 10, 1, 180],
    [172, 10, 1, 180],
    [172, 10, -1, 170],
    [170, 10, -1, 160],
    [0.3, 0.1, 1, 0.4],
    [0.3, 0.1, -1, 0.2],
    [5, 10, -1, 0],
    [0, 10, -1, 0],
  ] as const)('from %d in steps of %d, direction %d: %d', (value, step, direction, next) => {
    expect(nextStep(value, step, direction)).toBe(next)
  })

  it('stops at the most there may be', () => {
    expect(nextStep(4990, 100, 1, 5000)).toBe(5000)
    expect(nextStep(5000, 100, 1, 5000)).toBe(5000)
    expect(nextStep(99_999, 10, 1)).toBe(100_000)
    expect(nextStep(100_000, 10, 1)).toBe(100_000)
  })
})

describe('an amount as it is written', () => {
  it('has three decimals at most, and nothing for an unknown one', () => {
    expect(writtenAmount(0.12345)).toBe('0.123')
    expect(writtenAmount(145)).toBe('145')
    expect(writtenAmount(null)).toBe('')
    expect(writtenAmount(NaN)).toBe('')
  })
})

describe('a typed number', () => {
  it.each([
    ['81.4', 81.4],
    ['81,4', 81.4],
    ['81,', 81],
    ['.5', 0.5],
    ['0', 0],
    ['', null],
    [',', null],
  ])('%j is %d', (text, value) => {
    expect(typedNumber(text)).toEqual({ isNumber: true, value })
  })

  it.each(['-5', '1.2.3', '1,2,3', '5 kg', '1e3'])('%j is none', (text) => {
    expect(typedNumber(text)).toEqual({ isNumber: false })
  })

  it('is written with the sign of the language', () => {
    expect(writtenNumber(81.4, ',')).toBe('81,4')
    expect(writtenNumber(81.4, '.')).toBe('81.4')
    expect(writtenNumber(null, ',')).toBe('')
  })
})
