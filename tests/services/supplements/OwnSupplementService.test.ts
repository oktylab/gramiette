import { describe, expect, it } from 'vitest'
import { diary } from '@/contracts/diary'
import { intakes } from '@/contracts/intakes'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { nutrientLine, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'

const DATE = '2026-12-20'
const IRON = typedIn('Iron', [nutrientLine('iron', 14)])

describe('OwnSupplementService', () => {
  const app = openApp()

  it('knows how much zinc is in a powder that only says how much gluconate', async () => {
    const gluconate = { name: 'Zinc gluconate', amount: 70, unit: 'mg', amountBasis: 'compound' } as const
    const body = typedIn('Zinc powder', [{ ...gluconate, compoundId: 'zinc_gluconate' }], {
      form: 'powder',
      servingQuantity: 2,
      servingUnit: 'g',
    })
    const { supplement } = await app.ask(supplements.save, { body })
    expect(supplement).toMatchObject({
      source: 'user',
      servingWeightG: 2,
      ingredients: [{ nutrientCode: 'zinc', form: 'Zinc gluconate (anhydrous)', elementalSource: 'calculated' }],
    })
    // C12H22O14Zn weighs 455.674: 144.132 + 22.176 + 223.986 + 65.38, so 70 x 65.38 / 455.674
    expect(supplement.ingredients[0]?.elementalAmount).toBeCloseTo(10.04, 2)
  })

  it('changes a product, with a new label in place of the old one', async () => {
    const { supplement } = await app.ask(supplements.save, { body: IRON })
    const body = typedIn('Iron forte', [nutrientLine('iron', 28)], { barcode: '4006381333931' })
    const { supplement: changed } = await app.ask(supplements.update, { params: { id: supplement.id }, body })
    expect(changed).toMatchObject({ id: supplement.id, name: 'Iron forte', barcode: '4006381333931' })
    expect(changed.ingredients.map(({ amount }) => amount)).toEqual([28])
  })

  it('refuses a barcode that is none', async () => {
    expect(await app.refusal(supplements.save, { body: { ...IRON, barcode: '123' } })).toBe('invalid_barcode')
  })

  it('deletes a product, and what was taken of it stays until that is deleted too', async () => {
    const { supplement } = await app.ask(supplements.save, { body: typedIn('Zinc', [nutrientLine('zinc', 15)]) })
    const { intake } = await app.ask(intakes.save, { body: { supplementId: supplement.id, date: DATE, servings: 1 } })
    const zinc = async (): Promise<number | undefined> =>
      (await app.ask(diary.day, { params: { date: DATE } })).totals.supplements.totals.zinc

    await app.ask(supplements.remove, { params: { id: supplement.id } })
    expect(await app.refusal(supplements.get, { params: { id: supplement.id } })).toBe('not_found')
    expect(await zinc()).toBe(15)

    await app.ask(intakes.remove, { params: { id: intake.id } })
    expect(await zinc()).toBeUndefined()
    expect(await app.refusal(intakes.remove, { params: { id: intake.id } })).toBe('not_found')
  })

  describe('Undo', () => {
    it('puts it back with its label, its place in the stack and what was taken of it, once', async () => {
      const { supplement } = await app.ask(supplements.save, { body: IRON })
      const { id } = supplement
      const schedule = { times: ['08:00'], days: [1], servings: 2 }
      await app.ask(stack.save, { body: { supplementId: id, schedule, favourite: true, countsTowardTotals: false } })
      await app.ask(intakes.save, { body: { supplementId: id, date: DATE, servings: 1 } })
      const now = async (): Promise<object[]> => [
        (await app.ask(supplements.list, { query: {} })).items,
        (await app.ask(stack.list, { query: { date: DATE } })).items,
        (await app.ask(intakes.list, { query: { from: DATE, to: DATE } })).items,
      ]
      const before = await now()

      const { undo } = await app.ask(supplements.remove, { params: { id } })
      expect(await now()).toMatchObject([[], [], [{ supplementId: null }]])
      for (let press = 0; press < 2; press++) await app.ask(supplements.restore, { body: undo })
      expect(await now()).toEqual(before)
    })

    it('refuses what no deletion answered', async () => {
      const { supplement } = await app.ask(supplements.save, { body: IRON })
      const { undo } = await app.ask(supplements.remove, { params: { id: supplement.id } })
      const only = { supplement: { id: supplement.id }, ingredients: [], stack: null, intakeIds: [] }
      for (const body of [only, { ...undo, supplement: { ...undo.supplement, id: 'x' } }])
        expect(await app.refusal(supplements.restore, { body })).toBe('invalid_input')
    })
  })
})
