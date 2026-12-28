import { describe, expect, it } from 'vitest'
import type { NormalizedFood } from '@/domain/food'
import { type FoodRow, foodRow } from '@/rules/foods/foodRow'
import { mergeFood } from '@/rules/foods/mergeFood'
import { record } from '../../builders/foods'

const row = (over: Partial<NormalizedFood>): FoodRow => foodRow(record({ name: 'Hummus', ...over }))
const foundation = (energy?: number): FoodRow =>
  row({ name: 'Hummus, new', attribution: 'USDA Foundation', nutrients: energy === undefined ? {} : { energy } })
const legacy = row({ name: 'Hummus, old', attribution: 'USDA SR Legacy', nutrients: { energy: 400 } })

describe('mergeFood', () => {
  it('takes what the source says now, and adds its names to those that are here', () => {
    const there = row({ nutrients: { energy: 200 }, names: { fr: 'Houmous', de: 'Humus' } })
    const told = row({ nutrients: { energy: 210 }, names: { de: 'Hummus' } })
    expect(mergeFood(there, told)).toMatchObject({
      ...told,
      names: { fr: 'Houmous', de: 'Hummus' },
      searchText: 'hummus houmous',
    })
  })

  it('is found by every name it keeps, each once, and says the same when it is told again', () => {
    const there = row({ names: { fr: 'Houmous', de: 'Kichererbsenmus', nl: 'Hummus' } })
    const told = row({ names: { de: 'Hummus' }, synonyms: ['Chickpea dip'] })
    const once = mergeFood(there, told)
    expect(once?.searchText).toBe('hummus chickpea dip houmous')
    expect(once && mergeFood(once, told)).toEqual(once)
  })

  it('keeps the values, with their unit and marks, when the energy got lost', () => {
    const there = row({ nutrients: { energy: 46, protein: 3 }, basisUnit: 'ml', qualityFlags: ['prepared'] })
    const told = row({ name: 'Hummus, plain', nutrients: { protein: 4 }, brand: 'Alpage' })
    expect(mergeFood(there, told)).toEqual({
      ...told,
      basisUnit: 'ml',
      nutrients: { energy: 46, protein: 3 },
      completeness: there.completeness,
      qualityFlags: ['prepared'],
    })
  })

  it('prefers the measured set of the USDA, whichever came first and also without energy', () => {
    expect(mergeFood(foundation(300), legacy)).toBeNull()
    expect(mergeFood(legacy, foundation(300))?.nutrients).toEqual({ energy: 300 })
    expect(mergeFood(legacy, foundation())).toMatchObject({ name: 'Hummus, new', nutrients: {} })
  })
})
