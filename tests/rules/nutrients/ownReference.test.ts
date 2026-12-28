import { describe, expect, it } from 'vitest'
import type { NutrientCode } from '@/domain/nutrients'
import { ownReference, standardOf } from '@/rules/nutrients/ownReference'

type Profile = Parameters<typeof standardOf>[0]

const woman: Profile = {
  sex: 'female',
  calcAs: null,
  birthYear: 1996,
  lifeStage: 'none',
  settings: { nutrientSystem: 'efsa', nutrientRefs: {} },
}
const pregnant: Profile = { ...woman, lifeStage: 'pregnant2' }
const american = (profile: Profile): Profile => ({
  ...profile,
  settings: { ...profile.settings, nutrientSystem: 'dri' },
})
const needs = (profile: Profile, code: NutrientCode): number | undefined =>
  ownReference(code, standardOf(profile, 2026))?.reference.value

describe('what a person needs of a nutrient', () => {
  // iron in mg and folate in µg, as EFSA (2015, 2014) and the National Academies (2001, 1998) publish them
  it.each([
    ['a woman, EU', woman, 16, 330],
    ['pregnant, EU', pregnant, 16, 600],
    ['a woman, US', american(woman), 18, 400],
    ['pregnant, US', american(pregnant), 27, 600],
  ])('%s', (_, profile, iron, folate) => {
    expect(needs(profile, 'iron')).toBe(iron)
    expect(needs(profile, 'vitamin_b9')).toBe(folate)
  })

  it('takes the number a person chose, before either table and in every stage', () => {
    const chosen = { ...pregnant, settings: { ...pregnant.settings, nutrientRefs: { iron: 30 } } }
    expect(needs(chosen, 'iron')).toBe(30)
    expect(needs(american(chosen), 'iron')).toBe(30)
    expect(needs(chosen, 'vitamin_b9')).toBe(600)
  })

  it('names no need where no table has one', () => {
    expect(needs(woman, 'sugars')).toBeUndefined()
  })
})
