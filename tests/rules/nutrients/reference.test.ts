import { describe, expect, it as base } from 'vitest'
import { DRI_CODES, type NutrientCode } from '@/domain/nutrients'
import type { Sex } from '@/domain/person'
import { referenceFor } from '@/rules/nutrients/reference'
import type { ReferencePerson } from '@/rules/nutrients/referencePerson'

// expected numbers are typed from the published tables: EFSA 2017 values and Health Canada's DRI tables
type Need = ReturnType<typeof referenceFor>
type More = Partial<ReferencePerson>

/** `efsa(code, sex, age, more)`: the reference of the EU; `dri(code, sex, age, more)`: that of the US and Canada */
const it = base
  .extend(
    'efsa',
    () =>
      (code: NutrientCode, sex: Sex, age: number, more: More = {}): Need =>
        referenceFor(code, { sex, age, ...more }, 'efsa'),
  )
  .extend(
    'dri',
    () =>
      (code: NutrientCode, sex: Sex, age: number, more: More = {}): Need =>
        referenceFor(code, { sex, age, ...more }, 'dri'),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('referenceFor, European values', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the default', () => {
    expect(referenceFor('iron', { sex: 'male', age: 30 })).toEqual({
      value: 11,
      ar: 6,
      basis: 'PRI',
      ul: 40,
      ulKind: 'safe_level',
      limit: false,
      system: 'efsa',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    // code, sex, 15, 30, 51, 71
    ['iron', 'female', 13, 16, 11, 11],
    ['calcium', 'female', 1150, 950, 950, 950],
    ['zinc', 'male', 14.2, 11.7, 11.7, 11.7],
    ['vitamin_c', 'female', 90, 95, 95, 95],
    ['vitamin_a', 'male', 750, 750, 750, 750],
    ['iodine', 'male', 130, 150, 150, 150],
    ['vitamin_b9', 'female', 330, 330, 330, 330],
  ] as const)('%s, %s at 15, 30, 51 and 71', ([code, sex, ...want], { efsa }) => {
    expect([15, 30, 51, 71].map((age) => efsa(code, sex, age)?.value)).toEqual(want)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('pregnancy and breastfeeding', ({ efsa }) => {
    const p = (c: NutrientCode): (number | undefined)[] => [
      efsa(c, 'female', 30, { lifeStage: 'pregnant2' })?.value,
      efsa(c, 'female', 30, { lifeStage: 'lactating1' })?.value,
    ]
    expect(p('vitamin_b9')).toEqual([600, 500])
    expect(p('iodine')).toEqual([200, 200])
    expect(p('vitamin_c')).toEqual([105, 155])
    expect(p('vitamin_a')).toEqual([700, 1300])
    expect(p('iron')).toEqual([16, 16])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('thiamin, niacin and ALA follow the energy a body burns', ({ efsa }) => {
    // 0.1 mg and 1.6 mg per MJ, 0.5 % of energy: 2500 kcal is 10.46 MJ
    expect(efsa('vitamin_b1', 'male', 30, { energyKcal: 2500 })).toMatchObject({ value: 1.05, ar: 0.75 })
    expect(efsa('vitamin_b3', 'male', 30, { energyKcal: 2500 })).toMatchObject({ value: 16.74, ar: 13.6, ul: null })
    expect(efsa('omega3_ala', 'male', 30, { energyKcal: 2500 })?.value).toBe(1.39)
    // unknown burn: the 2000 kcal of the EU label
    expect(efsa('vitamin_b1', 'male', 30)?.value).toBe(0.84)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('referenceFor, US and Canada', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['iron', 'female', 15, 18, 8, 8],
    ['calcium', 'male', 1300, 1000, 1000, 1200],
    ['calcium', 'female', 1300, 1000, 1200, 1200],
    ['vitamin_d', 'male', 15, 15, 15, 20],
    ['phosphorus', 'male', 1250, 700, 700, 700],
    ['magnesium', 'female', 360, 310, 320, 320],
  ] as const)('%s, %s at 15, 30, 51 and 71', ([code, sex, ...want], { dri }) => {
    expect([15, 30, 51, 71].map((age) => dri(code, sex, age)?.value)).toEqual(want)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('iron in pregnancy', ({ dri }) => expect(dri('iron', 'female', 30, { lifeStage: 'pregnant1' })?.value).toBe(27))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the calcium ceiling falls at 51, the phosphorus ceiling at 71 and in pregnancy', ({ dri }) => {
    expect([15, 30, 50, 51, 71].map((a) => dri('calcium', 'male', a)?.ul)).toEqual([3000, 2500, 2500, 2000, 2000])
    expect([30, 70, 71].map((a) => dri('phosphorus', 'male', a)?.ul)).toEqual([4000, 4000, 3000])
    expect(dri('phosphorus', 'female', 30, { lifeStage: 'pregnant3' })?.ul).toBe(3500)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('referenceFor, who it is for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('"other" is the average of both', ({ efsa }) => {
    expect(efsa('iron', 'other', 30)).toMatchObject({ value: 13.5, ar: 6.5 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a life stage counts whatever the sex says', ({ efsa }) => {
    expect(efsa('vitamin_b9', 'other', 30, { lifeStage: 'pregnant2' })?.value).toBe(600)
    expect(efsa('vitamin_b9', 'male', 30, { lifeStage: 'pregnant2' })?.value).toBe(600)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers for every code, both systems, every age and stage, with an average requirement under the target', () => {
    for (const code of DRI_CODES)
      for (const system of ['efsa', 'dri'] as const)
        for (const lifeStage of ['none', 'pregnant1', 'lactating2'] as const)
          for (const age of [14, 15, 18, 19, 25, 31, 51, 71, 100]) {
            const r = referenceFor(code, { sex: 'female', age, lifeStage }, system)
            const { value = 0, ar = null } = r ?? {}
            expect(value, `${code} ${system} ${lifeStage} ${age}`).toBeGreaterThan(0)
            expect(ar ?? 0).toBeLessThan(value)
          }
    expect(referenceFor('energy', { sex: 'male', age: 30 })).toBeNull()
  })
})
