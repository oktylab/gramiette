import { describe, expect, it } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { addDays } from '@/domain/days'
import { dayGoal } from '@/features/food/sheet/dayGoal'
import { type LabelLine, lineFact } from '@/features/supplements/product/lineFact'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { END, MAN } from '../../../builders/nutrientDays'
import { person, weighed } from '../../../builders/pastWeeks'
import { openApp } from '../../../support/openApp'

const words = {
  t: translator('en'),
  fmt: makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' }),
}

describe('what an amount of a food is a share of', () => {
  const app = openApp()

  it('is the need of the Nutrients page and of a supplement, also with heavy work', async () => {
    const id = await person({ ...MAN, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    const { needs } = await app.ask(nutrients.needs, { query: { date: END } })
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    for (const { code, reference } of items)
      expect([code, dayGoal(code, { targets: null, needs })]).toEqual([code, reference])

    // niacin goes with the energy burned: 13.4 mg on a label, far more here
    const niacin = dayGoal('vitamin_b3', { targets: null, needs }) ?? 0
    expect(niacin).toBeGreaterThan(20)
    const facts = { id: 'one', position: 0, name: 'Niacin', unit: 'mg', form: null, notes: null }
    const tablet: LabelLine = {
      ...facts,
      amount: niacin,
      amountBasis: 'nutrient',
      nutrientCode: 'vitamin_b3',
      elementalAmount: niacin,
      elementalSource: 'declared',
    }
    expect(lineFact(tablet, 1, needs, words)).toBe('100 % of a day')
  })

  it('is the target of the day where the person has one, and nothing until it is known', () => {
    const needs = { sodium: 2000, iron: 11 }
    expect(dayGoal('sodium', { targets: { sodium: 1500 }, needs })).toBe(1500)
    expect(dayGoal('sodium', { targets: { energy: 2100 }, needs })).toBe(2000)
    expect(dayGoal('energy', { targets: { energy: 2100 }, needs })).toBe(2100)
    expect(dayGoal('iron', { targets: null, needs: undefined })).toBeUndefined()
    expect(dayGoal('starch', { targets: null, needs })).toBeUndefined()
  })
})
