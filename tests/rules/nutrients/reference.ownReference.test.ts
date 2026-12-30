import { describe, expect, it as base } from 'vitest'
import type { NutrientCode } from '@/domain/nutrients'
import { ownReference, standardOf } from '@/rules/nutrients/reference'

type Profile = Parameters<typeof standardOf>[0]

const it = base.extend(
  'needs',
  () =>
    (code: NutrientCode, settings: Partial<Profile['settings']> = {}, lifeStage: Profile['lifeStage'] = 'none') => {
      const facts = { sex: 'female', calcAs: null, birthYear: 1996, lifeStage } as const
      const profile = { ...facts, settings: { nutrientSystem: 'efsa' as const, nutrientRefs: {}, ...settings } }
      return ownReference(code, standardOf(profile, 2026))?.reference.value
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('ownReference, what a person needs of a nutrient', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a woman, EU', 'efsa', 'none', 16, 330],
    ['pregnant, EU', 'efsa', 'pregnant2', 16, 600],
    ['a woman, US', 'dri', 'none', 18, 400],
    ['pregnant, US', 'dri', 'pregnant2', 27, 600],
  ] as const)('%s', ([, nutrientSystem, lifeStage, iron, folate], { needs }) => {
    expect(needs('iron', { nutrientSystem }, lifeStage)).toBe(iron)
    expect(needs('vitamin_b9', { nutrientSystem }, lifeStage)).toBe(folate)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the number a person chose, before either table and in every stage', ({ needs }) => {
    const nutrientRefs = { iron: 30 }
    expect(needs('iron', { nutrientRefs }, 'pregnant2')).toBe(30)
    expect(needs('iron', { nutrientRefs, nutrientSystem: 'dri' }, 'pregnant2')).toBe(30)
    expect(needs('vitamin_b9', { nutrientRefs }, 'pregnant2')).toBe(600)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names no need where no table has one', ({ needs }) => {
    expect(needs('sugars')).toBeUndefined()
  })
})
