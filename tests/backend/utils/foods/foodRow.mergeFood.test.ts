import { describe, expect, it as base } from 'vitest'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { foodRow, mergeFood, type FoodToStore } from '@/backend/utils/foods/foodRow'
import { record } from '../../../plugins/builders/foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'row',
  () =>
    (over: Partial<NormalizedFood>): FoodToStore =>
      foodRow(record({ name: 'Hummus', ...over })),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('mergeFood', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is found by every name it keeps, each once, and says the same when it is told again', ({ row }) => {
    const there = row({ names: { fr: 'Houmous', de: 'Kichererbsenmus', nl: 'Hummus' } })
    const told = row({ names: { de: 'Hummus' }, synonyms: ['Chickpea dip'] })
    const once = mergeFood(there, told)
    expect(once?.searchText).toBe('hummus chickpea dip houmous')
    expect(once && mergeFood(once, told)).toEqual(once)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the values, with their unit and marks, when the energy got lost', ({ row }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('prefers the measured set of the USDA, whichever came first and also without energy', ({ row }) => {
    const legacy = row({ name: 'Hummus, old', attribution: 'USDA SR Legacy', nutrients: { energy: 400 } })
    const unmeasured = row({ name: 'Hummus, new', attribution: 'USDA Foundation', nutrients: {} })
    const foundation = row({ name: 'Hummus, new', attribution: 'USDA Foundation', nutrients: { energy: 300 } })
    expect(mergeFood(foundation, legacy)).toBeNull()
    expect(mergeFood(legacy, foundation)?.nutrients).toEqual({ energy: 300 })
    expect(mergeFood(legacy, unmeasured)).toMatchObject({ name: 'Hummus, new', nutrients: {} })
  })
})
