import { describe, expect } from 'vitest'
import { dayGoal } from '@/frontend/utils/foods/foodNutrientOrder'
import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { addDays } from '@/shared/utils/days'
import { END, MAN_PROFILE } from '../../../plugins/builders/nutrientDays'
import { person, weighed } from '../../../plugins/builders/pastWeeks'
import { it } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('dayGoal, what an amount of a food is a share of', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the need of the Nutrients page, also with heavy work', async ({ app }) => {
    const id = await person({ ...MAN_PROFILE, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    const needs = await app.ask(nutrients.needs, { query: { date: END } })
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    for (const { code, reference } of items)
      expect([code, dayGoal(code, { targets: null, needs })]).toEqual([code, reference])

    const niacin = dayGoal('vitamin_b3', { targets: null, needs }) ?? 0
    expect(niacin).toBeGreaterThan(20)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the target of the day where the person has one, and nothing until it is known', () => {
    const needs = { sodium: 2000, iron: 11 }
    expect(dayGoal('sodium', { targets: { sodium: 1500 }, needs })).toBe(1500)
    expect(dayGoal('sodium', { targets: { energy: 2100 }, needs })).toBe(2000)
    expect(dayGoal('energy', { targets: { energy: 2100 }, needs })).toBe(2100)
    expect(dayGoal('iron', { targets: null, needs: undefined })).toBeUndefined()
    expect(dayGoal('starch', { targets: null, needs })).toBeUndefined()
  })
})
