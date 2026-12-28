import { describe, expect, it } from 'vitest'
import { type AverageMeal, diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { targets } from '@/contracts/targets'
import type { NutrientMap } from '@/domain/nutrients'
import { openApp } from '../../support/openApp'

const TODAY = '2026-03-16'
// what a usual breakfast would never be
const FEAST = { energy: 9000 }

describe('an average meal', () => {
  const app = openApp()

  const averageOf = (meal: string): Promise<AverageMeal> => app.ask(diary.average, { query: { meal, date: TODAY } })

  async function ate(date: string, nutrients: NutrientMap, mealSlot = 'breakfast'): Promise<void> {
    const custom = { name: 'Bowl', nutrients }
    await app.ask(diaryEntries.add, { body: { date, mealSlot, custom, amount: 1, unit: 'serving' } })
  }

  // 410, 510 and 370 kcal, with 15, 20 and 9.4 g of protein; the second day says nothing about its fibre
  async function threeBreakfasts(): Promise<void> {
    await ate('2026-03-02', { energy: 320, protein: 12 })
    await ate('2026-03-02', { energy: 90, protein: 3, fibre: 4.5 })
    await ate('2026-03-05', { energy: 510, protein: 20 })
    await ate('2026-03-09', { energy: 370, protein: 9.4, fibre: 3 })
  }
  // 1290 / 3, 44.4 / 3 and 7.5 / 3
  const THEIR_MEAN = { energy: 430, protein: 14.8, fibre: 2.5 }

  it('is a quarter of what an adult needs for the breakfast of somebody new', async () => {
    // the label's reference intakes: 2000 kcal, 50 g of protein, 260 g of carbohydrate, 70 g of fat
    const nutrients = { energy: 500, protein: 12.5, carbohydrate: 65, fat: 17.5 }
    expect(await averageOf('breakfast')).toEqual({
      basis: 'typical',
      days: 0,
      share: 0.25,
      fromTargets: false,
      nutrients,
    })
  })

  it('is a share of their own target once they have one, and of nothing it does not name', async () => {
    const own = { energy: 1800, protein: 120 }
    await app.ask(targets.save, { body: { effectiveFrom: '2026-01-01', targets: own } })
    // 30 %
    const nutrients = { energy: 540, protein: 36 }
    expect(await averageOf('lunch')).toEqual({ basis: 'typical', days: 0, share: 0.3, fromTargets: true, nutrients })
  })

  it('is still the usual one after two days', async () => {
    await ate('2026-03-02', FEAST)
    await ate('2026-03-05', FEAST)
    expect(await averageOf('breakfast')).toMatchObject({ basis: 'typical', days: 2, nutrients: { energy: 500 } })
  })

  it('is the mean of what they had from three days on', async () => {
    await threeBreakfasts()
    expect(await averageOf('breakfast')).toMatchObject({ basis: 'own', days: 3, nutrients: THEIR_MEAN })
  })

  it('is made of this meal on the days before, and not of those long gone', async () => {
    await threeBreakfasts()
    await ate(TODAY, FEAST)
    await ate('2026-03-10', FEAST, 'lunch')
    await ate('2025-09-30', FEAST)
    expect(await averageOf('breakfast')).toMatchObject({ days: 3, nutrients: THEIR_MEAN })
  })

  it('is not made of averages', async () => {
    await threeBreakfasts()
    const snapshot = {
      name: 'My average breakfast',
      source: 'average',
      basisUnit: 'serving' as const,
      nutrients: FEAST,
      servings: [{ id: 'bowl', label: 'bowl', quantity: 1, unit: 'serving' as const }],
      defaultServingId: 'bowl',
    }
    const entry = { date: '2026-03-12', mealSlot: 'breakfast', amount: 1, unit: 'serving' }
    await app.ask(diaryEntries.add, { body: { ...entry, sourceKind: 'custom', snapshot } })
    expect(await averageOf('breakfast')).toMatchObject({ days: 3, nutrients: THEIR_MEAN })
  })

  it.each([
    ['a meal they do not have', { meal: 'second breakfast', date: TODAY }, 'not_found'],
    ['drinks', { meal: 'drinks', date: TODAY }, 'not_found'],
    ['a day that is none', { meal: 'lunch', date: '2026-02-29' }, 'invalid_date'],
    ['no day', { meal: 'lunch' }, 'invalid_date'],
  ])('cannot be asked for %s', async (_what, query, code) => {
    expect(await app.refusal(diary.average, { query })).toBe(code)
  })
})
