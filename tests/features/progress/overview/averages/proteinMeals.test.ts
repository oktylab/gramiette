import { describe, expect, it } from 'vitest'
import { proteinMeals } from '@/features/progress/overview/averages/proteinMeals'
import { historyDay } from '../../../../builders/historyDays'

describe('meals with enough protein', () => {
  it('is the average over whole days', () => {
    const days = [historyDay({ mealProtein: [30, 10, 45, 29] }), historyDay({ mealProtein: [32, 31, 35] })]
    expect(proteinMeals(days, 75, 4)).toEqual({ count: 2.5, goal: 4, per: 30 })
  })

  it('leaves out days that are not whole', () => {
    const days = [
      historyDay({ mealProtein: [30, 30, 30] }),
      historyDay({ mealProtein: [5], incomplete: true }),
      historyDay({ mealProtein: [5], partial: ['protein'] }),
      historyDay({ mealProtein: [5], food: { energy: 799 } }),
      historyDay({ mealProtein: [], logged: false }),
    ]
    expect(proteinMeals(days, 75, 3)).toEqual({ count: 3, goal: 3, per: 30 })
  })

  it('uses the target without a weight, and says nothing without either', () => {
    expect(proteinMeals([historyDay({ mealProtein: [40, 39] })], null, 4)).toEqual({ count: 1, goal: 4, per: 40 })
    expect(proteinMeals([historyDay({ mealProtein: [40], targets: null })], null, 4)).toBeNull()
    expect(proteinMeals([], 75, 4)).toBeNull()
  })
})
