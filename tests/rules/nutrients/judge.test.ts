import { describe, expect, it } from 'vitest'
import { folateOf, niacinOf, towardsLimit, type LabelRow } from '@/rules/nutrients/forms'
import { judge, type Evidence } from '@/rules/nutrients/judge'

const iron = { value: 11, ar: 6, ul: 40, limit: false }
const rule = { minDays: 7, cvWithin: 0.35, assumed: false }
const days = (food: number, more: Partial<Evidence> = {}): Evidence => ({
  days: 14,
  food,
  supplements: 0,
  coverage: 1,
  cvObserved: null,
  towardsUl: food,
  supplementsTowardsUl: 0,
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
  it('says nothing before the days are there, except what tablets alone show', () => {
    expect(judge(iron, rule, days(3, { days: 6 }))).toBe('collecting')
    expect(judge(iron, rule, days(3, { days: 0, supplementsTowardsUl: 45 }))).toBe('high')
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
  it('a limit on supplements ignores food', () => {
    const magnesium = { value: 350, ar: null, ul: 250, limit: false }
    expect(judge(magnesium, rule, days(600, { towardsUl: 0 }))).toBe('good')
    expect(judge(magnesium, rule, days(100, { supplements: 300, towardsUl: 300 }))).toBe('high')
  })
})

describe('the form on the label', () => {
  const row = (
    nutrientCode: string,
    name: string,
    form: string | null,
    unit = 'µg',
    elementalAmount = 400,
  ): LabelRow => ({ nutrientCode, name, form, unit, elementalAmount })
  it('400 µg folic acid is 680 µg of folate equivalents, once', () => {
    expect(folateOf([row('vitamin_b9', 'Folic acid', null)], 400)).toEqual({ dfe: 680, folicAcid: 400 })
    expect(folateOf([row('vitamin_b9', 'Vitamine B9', 'acide folique')], 400)).toEqual({ dfe: 680, folicAcid: 400 })
    const us = folateOf([row('vitamin_b9', 'Folate', 'as Folic Acid', 'mcg DFE', 680)], 680)
    expect(us.dfe).toBe(680)
    expect(us.folicAcid).toBeCloseTo(400, 6)
    expect(folateOf([row('vitamin_b9', 'Folate', '5-MTHF')], 200).dfe).toBe(340)
  })
  it('a label that does not name the form is not guessed', () => {
    expect(folateOf([row('vitamin_b9', 'Folate', null)], 400)).toEqual({ dfe: 400, folicAcid: 0 })
    expect(folateOf([], 400)).toEqual({ dfe: 400, folicAcid: 0 })
    expect(niacinOf([row('vitamin_b3', 'Niacin', null, 'mg')], 400)).toEqual({ nicotinamide: 0, nicotinic_acid: 0 })
  })
  it('retinol counts towards the vitamin A limit, beta-carotene does not', () => {
    expect(towardsLimit([row('vitamin_a', 'Vitamin A', 'retinyl palmitate')], 'vitamin_a', 800, 'retinol')).toBe(800)
    expect(towardsLimit([row('vitamin_a', 'Vitamin A', 'beta-carotene')], 'vitamin_a', 800, 'retinol')).toBe(0)
  })
  it('tells the two niacins apart', () => {
    expect(niacinOf([row('vitamin_b3', 'Niacin', 'niacinamide', 'mg')], 400).nicotinamide).toBe(400)
    expect(niacinOf([row('vitamin_b3', 'Vitamine B3', 'acide nicotinique', 'mg')], 400).nicotinic_acid).toBe(400)
  })
})
