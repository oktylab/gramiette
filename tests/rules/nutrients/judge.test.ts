import { describe, expect, it } from 'vitest'
import { judge, type Evidence } from '@/rules/nutrients/judge'

const iron = { value: 11, ar: 6, ul: 40, limit: false }
const rule = { minDays: 7, cvWithin: 0.35, assumed: false }
const days = (average: number, more: Partial<Evidence> = {}): Evidence => ({
  days: 14,
  average,
  coverage: 1,
  cvObserved: null,
  ...more,
})

describe('low, good, high or not enough data', () => {
  it('low needs the average requirement, not the target', () => {
    // 4 + 1.28 x 0.374 = 4.48, under 6
    expect(judge(iron, rule, days(4))).toBe('low')
    // 8 of 11 mg is 73 % of the target and proves nothing
    expect(judge(iron, rule, days(8, { coverage: 0.9 }))).toBe('between')
    // 5.5 is under 6, but the margin (0.66) reaches it
    expect(judge(iron, rule, days(5.5))).toBe('between')
  })
  it('a person whose days differ more needs more proof', () => {
    // 5 + 0.60 is under 6; with days that vary by 100 % the margin is 1.28
    expect(judge(iron, rule, days(5))).toBe('low')
    expect(judge(iron, rule, days(5, { cvObserved: 1 }))).toBe('between')
  })
  it('foods that do not state it: below 80 % of the energy no shortage is claimed', () => {
    expect(judge(iron, rule, days(3, { coverage: 0.79 }))).toBe('unknown')
    expect(judge(iron, rule, days(3, { coverage: 0.8 }))).toBe('low')
    expect(judge(iron, rule, days(0, { coverage: 0 }))).toBe('unknown')
  })
  it('enough and too much are known from part of the food', () => {
    expect(judge(iron, rule, days(11, { coverage: 0.2 }))).toBe('good')
    expect(judge(iron, rule, days(41, { coverage: 0.2 }))).toBe('high')
  })
  it('says nothing before the days are there', () => {
    expect(judge(iron, rule, days(3, { days: 6 }))).toBe('collecting')
    expect(judge(iron, rule, days(45, { days: 6 }))).toBe('collecting')
  })
  it('an adequate intake or a hidden second source is never "low"', () => {
    expect(judge({ ...iron, ar: null }, rule, days(1))).toBe('between')
    expect(judge(iron, { ...rule, neverSayLow: 'the sun' }, days(1))).toBe('between')
  })
  it('a ceiling can be passed, never proven kept', () => {
    const sodium = { value: 2000, ar: null, ul: null, limit: true }
    expect(judge(sodium, rule, days(2001, { coverage: 0.3 }))).toBe('high')
    expect(judge(sodium, rule, days(900))).toBe('no_excess_seen')
  })
})
