import { describe, expect, it as base } from 'vitest'
import { DRI_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import { ownReference, referenceFor, standardOf } from '@/backend/utils/nutrients/reference'
import type { PersonFacts, ReferencePerson } from '@/backend/utils/nutrients/referencePerson'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Need = ReturnType<typeof referenceFor>
type Asked = (code: NutrientCode, sex: ReferencePerson['sex'], age: number, more?: Partial<ReferencePerson>) => Need

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'efsa',
    (): Asked =>
      (code, sex, age, more = {}) =>
        referenceFor(code, { sex, age, ...more }, 'efsa'),
  )
  .extend(
    'dri',
    (): Asked =>
      (code, sex, age, more = {}) =>
        referenceFor(code, { sex, age, ...more }, 'dri'),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person needs, by the tables of the EU', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['iron', 'female', 13, 16, 11, 11],
    ['calcium', 'female', 1150, 950, 950, 950],
    ['zinc', 'male', 14.2, 11.7, 11.7, 11.7],
    ['vitamin_c', 'female', 90, 95, 95, 95],
    ['vitamin_a', 'male', 750, 750, 750, 750],
    ['iodine', 'male', 130, 150, 150, 150],
    ['vitamin_b9', 'female', 330, 330, 330, 330],
  ] as const)('is, of %s for a %s of 15, 30, 51 and 71 years', ([code, sex, ...want], { efsa }) => {
    expect([15, 30, 51, 71].map((age) => efsa(code, sex, age)?.value)).toEqual(want)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['vitamin_b9', 600, 500],
    ['iodine', 200, 200],
    ['vitamin_c', 105, 155],
    ['vitamin_a', 700, 1300],
    ['iron', 16, 16],
  ] as const)('is, of %s with a child: %s, and %s while it is breastfed', ([code, pregnant, nursing], { efsa }) => {
    expect(efsa(code, 'female', 30, { lifeStage: 'pregnant2' })?.value).toBe(pregnant)
    expect(efsa(code, 'female', 30, { lifeStage: 'lactating1' })?.value).toBe(nursing)
    expect(efsa(code, 'other', 30, { lifeStage: 'pregnant2' })?.value, 'whatever the sex says').toBe(pregnant)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its limits with it, and follows the energy a body burns where the table says so', ({ efsa }) => {
    expect(referenceFor('iron', { sex: 'male', age: 30 }), 'taken when nothing was chosen').toEqual({
      value: 11,
      ar: 6,
      basis: 'PRI',
      ul: 40,
      ulKind: 'safe_level',
      limit: false,
      system: 'efsa',
    })
    const burns = { energyKcal: 2500 }
    expect(efsa('vitamin_b1', 'male', 30, burns)).toMatchObject({ value: 1.05, ar: 0.75 })
    expect(efsa('vitamin_b3', 'male', 30, burns)).toMatchObject({ value: 16.74, ar: 13.6, ul: null })
    expect(efsa('omega3_ala', 'male', 30, burns)?.value).toBe(1.39)
    expect(efsa('vitamin_b1', 'male', 30)?.value, 'the 2,000 kcal of a label').toBe(0.84)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person needs, by the tables of the US and Canada', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['iron', 'female', 15, 18, 8, 8],
    ['calcium', 'male', 1300, 1000, 1000, 1200],
    ['calcium', 'female', 1300, 1000, 1200, 1200],
    ['vitamin_d', 'male', 15, 15, 15, 20],
    ['phosphorus', 'male', 1250, 700, 700, 700],
    ['magnesium', 'female', 360, 310, 320, 320],
  ] as const)('is, of %s for a %s of 15, 30, 51 and 71 years', ([code, sex, ...want], { dri }) => {
    expect([15, 30, 51, 71].map((age) => dri(code, sex, age)?.value)).toEqual(want)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has limits that change with age and with a child', ({ dri }) => {
    expect(dri('iron', 'female', 30, { lifeStage: 'pregnant1' })?.value).toBe(27)
    expect([15, 30, 50, 51, 71].map((age) => dri('calcium', 'male', age)?.ul)).toEqual([3000, 2500, 2500, 2000, 2000])
    expect([30, 70, 71].map((age) => dri('phosphorus', 'male', age)?.ul)).toEqual([4000, 4000, 3000])
    expect(dri('phosphorus', 'female', 30, { lifeStage: 'pregnant3' })?.ul).toBe(3500)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('whom the tables are read for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, Partial<PersonFacts>, object]>([
    ['who told nothing: a grown-up between the two sexes', {}, { sex: 'other', age: 30, lifeStage: 'none' }],
    ['who is of another sex and chose a table', { sex: 'other', calcAs: 'male' }, { sex: 'male' }],
    ['a woman with a choice left over from before', { sex: 'female', calcAs: 'male' }, { sex: 'female' }],
    ['who is 41 this year', { birthYear: 1985 }, { age: 41 }],
    ['a child, for whom the tables begin at 14', { birthYear: 2019 }, { age: 14 }],
    ['a typing error', { birthYear: 1885 }, { age: 100 }],
  ])('%s', ([, told, person]) => {
    const facts = { sex: null, calcAs: null, birthYear: null, ...told }
    const settings = { nutrientSystem: 'efsa', nutrientRefs: {} } as const
    expect(standardOf({ ...facts, settings }, 2026).person).toMatchObject(person)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives who is of neither sex the average, and everybody the number they chose', ({ efsa }) => {
    expect(efsa('iron', 'other', 30)).toMatchObject({ value: 13.5, ar: 6.5 })
    const facts = { sex: 'female', calcAs: null, birthYear: 1996, lifeStage: 'pregnant2' } as const
    for (const nutrientSystem of ['efsa', 'dri'] as const) {
      const chosen = standardOf({ ...facts, settings: { nutrientSystem, nutrientRefs: { iron: 5 } } }, 2026)
      const iron = ownReference('iron', chosen)?.reference
      expect(iron?.value, nutrientSystem).toBe(5)
      expect(ownReference('vitamin_b9', chosen)?.reference.value, nutrientSystem).toBe(600)
      expect(ownReference('sugars', chosen), 'no table has one').toBeNull()
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers for every nutrient, age and stage, with what half of all need under what all do', () => {
    const systems = ['efsa', 'dri'] as const
    const stages = ['none', 'pregnant1', 'lactating2'] as const
    for (const code of DRI_CODES)
      for (const system of systems)
        for (const lifeStage of stages)
          for (const age of [14, 15, 18, 19, 25, 31, 51, 71, 100]) {
            const need = referenceFor(code, { sex: 'female', age, lifeStage }, system)
            const { value = 0, ar = null } = need ?? {}
            const who = `${code} ${system} ${lifeStage} ${age}`
            expect(value, who).toBeGreaterThan(0)
            expect(ar ?? 0, who).toBeLessThan(value)
          }
  })
})
