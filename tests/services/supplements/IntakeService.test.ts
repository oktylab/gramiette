import { describe, expect, it } from 'vitest'
import { diary, type DiaryDay } from '@/contracts/diary'
import { type Intake, intakes } from '@/contracts/intakes'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import type { Sent } from '@/core/endpoint'
import { plain } from '../../builders/foods'
import { nutrientLine, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'
import { eaten, stored } from '../../support/person'

const MONDAY = '2026-04-13'
const TUESDAY = '2026-04-14'
const BAR_CODE = '7622210449283'
// a drink powder for bones, with calcium as chalk
const BONE_POWDER = typedIn(
  'Bone powder',
  [
    nutrientLine('energy', 25, { unit: 'kcal' }),
    nutrientLine('vitamin_d', 0.01),
    { name: 'Chalk', amount: 0.5, unit: 'g', amountBasis: 'compound', compoundId: 'calcium_carbonate' },
    { name: 'Horsetail', amount: 80, unit: 'mg', amountBasis: 'ingredient' },
  ],
  { barcode: BAR_CODE },
)

describe('a supplement that is taken', () => {
  const app = openApp()

  const buy = async (): Promise<string> => (await app.ask(supplements.save, { body: BONE_POWDER })).supplement.id
  async function take(supplementId: string, more: Partial<Sent<typeof intakes.save>['body']> = {}): Promise<Intake> {
    const body = { supplementId, date: MONDAY, servings: 1, ...more }
    return (await app.ask(intakes.save, { body })).intake
  }
  const monday = (): Promise<DiaryDay> => app.ask(diary.day, { params: { date: MONDAY } })

  it('brings its nutrients, as many times as it was taken, and keeps the label it had', async () => {
    const { nutrients, nutrientFlags, snapshot } = await take(await buy(), { servings: 3 })
    // 3 x 500 mg of chalk, of which 40.044 % are calcium
    expect(nutrients.calcium).toBeCloseTo(600.7, 1)
    expect(nutrients.vitamin_d).toBeCloseTo(30)
    expect(nutrients.energy).toBe(75)
    expect(Object.keys(nutrients)).toHaveLength(3)
    expect(nutrientFlags).toEqual({ calcium: 'calculated' })
    expect(snapshot.ingredients.map(({ name }) => name)).toContain('Horsetail')
  })

  it('stands in the list of its days, the latest one on top', async () => {
    const supplementId = await buy()
    const early = await take(supplementId, { takenAt: '2026-04-13T06:45:00Z' })
    const late = await take(supplementId, { date: TUESDAY, takenAt: '2026-04-14T21:10:00Z', notes: 'with milk' })
    expect(late).toMatchObject({ date: TUESDAY, notes: 'with milk', scheduledTime: null })
    const between = async (from: string, to: string): Promise<Intake[]> =>
      (await app.ask(intakes.list, { query: { from, to } })).items
    expect(await between(MONDAY, TUESDAY)).toEqual([late, early])
    expect(await between(MONDAY, MONDAY)).toEqual([early])
  })

  it('counts or not as its place in the stack says, unless this one says otherwise', async () => {
    const supplementId = await buy()
    expect((await take(supplementId)).countsTowardTotals).toBe(true)
    await app.ask(stack.save, { body: { supplementId, countsTowardTotals: false } })
    expect((await take(supplementId)).countsTowardTotals).toBe(false)
    expect((await take(supplementId, { countsTowardTotals: true })).countsTowardTotals).toBe(true)
  })

  it('has to be there', async () => {
    const body = { supplementId: crypto.randomUUID(), date: MONDAY, servings: 1 }
    expect(await app.refusal(intakes.save, { body })).toBe('not_found')
  })

  it('stands beside the food of the day, and in the sum of both', async () => {
    const [toast = ''] = await stored(plain('toast', 'Toast', 260))
    await eaten(toast, { date: MONDAY })
    await take(await buy())
    const { food, supplements: taken, combined } = (await monday()).totals
    expect([food, taken, combined].map(({ totals }) => totals.energy)).toEqual([260, 25, 285])
  })

  it('is seen on the day, but in no sum, when it does not count', async () => {
    const { id } = await take(await buy(), { countsTowardTotals: false })
    const { supplementIntakes, totals } = await monday()
    expect(supplementIntakes.map((intake) => intake.id)).toEqual([id])
    expect([totals.supplements.totals, totals.combined.totals]).toEqual([{}, {}])
  })

  it('is pointed at when the pack was scanned as a food as well', async () => {
    const pack = plain(BAR_CODE, 'Bone powder', 310, { source: 'off', barcode: BAR_CODE, barcodeAliases: [BAR_CODE] })
    const [asFood = ''] = await stored(pack)
    const { id } = await take(await buy())
    expect((await monday()).possibleDoubleCount).toEqual([])
    await eaten(asFood, { date: MONDAY, amount: 8 })
    expect((await monday()).possibleDoubleCount).toEqual([id])
  })
})
