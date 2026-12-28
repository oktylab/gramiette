import { describe, expect, it } from 'vitest'
import { intakes } from '@/contracts/intakes'
import { type NutrientItem, nutrients } from '@/contracts/nutrients'
import { supplements } from '@/contracts/supplements'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { ateFor, END, MAN, tookTablets } from '../../builders/nutrientDays'
import { person } from '../../builders/pastWeeks'
import { nutrientLine, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'

describe('upper limits', () => {
  const app = openApp()
  const about = async (code: DriCode): Promise<NutrientItem | undefined> => {
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    return items.find((item) => item.code === code)
  }

  it('magnesium from food never counts, from tablets it does, on the first day', async () => {
    await person(MAN)
    await ateFor(app, { energy: 2200, magnesium: 600 }, { days: 8, name: 'Almonds' })
    expect(await about('magnesium')).toMatchObject({
      ul: 250,
      ulScope: 'supplements',
      status: 'good',
      judged: { towardsUl: 0 },
    })
    await tookTablets(app, 'magnesium', 300, { days: 1, form: 'citrate' })
    expect(await about('magnesium')).toMatchObject({ status: 'high', judged: { towardsUl: 300 } })
  })

  it('vitamin A: carrots and beta-carotene raise no alarm, retinol does', async () => {
    await person(MAN)
    await ateFor(app, { energy: 2200, vitamin_a: 4000 }, { days: 8, name: 'Carrots' })
    await tookTablets(app, 'vitamin_a', 3500, { days: 8, unit: 'µg', form: 'beta-carotene' })
    expect(await about('vitamin_a')).toMatchObject({ ul: 3000, status: 'unknown', judged: { towardsUl: 0 } })
    await tookTablets(app, 'vitamin_a', 3500, { days: 8, unit: 'µg', form: 'retinyl palmitate' })
    expect(await about('vitamin_a')).toMatchObject({ ul: 3000, status: 'high' })
  })

  it('vitamin A: the retinol in a row under the total counts, not the total', async () => {
    await person(MAN)
    const took = async (name: string, form: string | null, retinol: number): Promise<void> => {
      const lines = [
        nutrientLine('vitamin_a', 3600, { name: 'Vitamin A', unit: 'mcg RAE', form }),
        nutrientLine('vitamin_a', retinol, { name: 'Retinol', unit: 'mcg' }),
      ]
      const { supplement } = await app.ask(supplements.save, { body: typedIn(name, lines) })
      await app.ask(intakes.save, { body: { supplementId: supplement.id, servings: 1, date: END } })
    }
    await took('Mixed', 'beta-carotene, retinyl palmitate', 600)
    expect(await about('vitamin_a')).toMatchObject({ status: 'unknown', judged: { towardsUl: 600 } })
    await took('Strong', null, 3300)
    expect(await about('vitamin_a')).toMatchObject({ ul: 3000, status: 'high', judged: { towardsUl: 3900 } })
  })

  // 400 µg of folic acid are 680 µg of folate equivalents.
  it.each([
    ['as it is', 400, 'µg'],
    ['in equivalents', 680, 'mcg DFE'],
  ])('folic acid %s counts 1.7 times towards the target and once towards the limit', async (_, amount, unit) => {
    await person(MAN)
    await ateFor(app, { energy: 2200, vitamin_b9: 0 }, { days: 14 })
    await tookTablets(app, 'vitamin_b9', amount, { days: 14, unit, form: 'folic acid' })
    expect(await about('vitamin_b9')).toMatchObject({
      avg: 680,
      avgSupp: 680,
      reference: 330,
      ul: 1000,
      status: 'good',
      judged: { towardsUl: 400 },
    })
  })

  // 21 CFR 101.9(c)(8)(vii): US labels state folate in DFE and the folic acid in it in brackets.
  it('folic acid in a row under the folate counts once towards the limit, and is not added to the target', async () => {
    await person(MAN)
    await ateFor(app, { energy: 2200, vitamin_b9: 0 }, { days: 1 })
    const lines = [
      nutrientLine('vitamin_b9', 680, { name: 'Folate', unit: 'mcg DFE' }),
      nutrientLine('vitamin_b9', 400, { name: 'Folic acid', unit: 'mcg' }),
    ]
    const { supplement } = await app.ask(supplements.save, { body: typedIn('Prenatal', lines) })
    await app.ask(intakes.save, { body: { supplementId: supplement.id, servings: 3, date: END } })
    // 3 x 680 and 3 x 400
    expect(await about('vitamin_b9')).toMatchObject({
      avgSupp: 2040,
      ul: 1000,
      status: 'high',
      judged: { towardsUl: 1200 },
    })
  })

  it('niacin: the limit of the form on the label, none when it does not say', async () => {
    await person(MAN)
    await tookTablets(app, 'vitamin_b3', 50, { days: 1, form: null })
    expect(await about('vitamin_b3')).toMatchObject({ ul: null, status: 'unknown' })
    await tookTablets(app, 'vitamin_b3', 50, { days: 1, form: 'nicotinic acid' })
    expect(await about('vitamin_b3')).toMatchObject({ ul: 10, status: 'high', judged: { towardsUl: 50 } })
  })

  it('niacin: the form that is furthest over its own limit is the one shown', async () => {
    await person(MAN)
    const both = [
      nutrientLine('vitamin_b3', 480, { name: 'Nicotinamide' }),
      nutrientLine('vitamin_b3', 20, { name: 'Nicotinic acid' }),
    ]
    const { supplement } = await app.ask(supplements.save, { body: typedIn('Two forms', both) })
    const { intake } = await app.ask(intakes.save, { body: { supplementId: supplement.id, servings: 1, date: END } })
    // 480 of 900 is fine, 20 of 10 is not
    expect(await about('vitamin_b3')).toMatchObject({ ul: 10, status: 'high', judged: { towardsUl: 20 } })
    await app.ask(intakes.remove, { params: { id: intake.id } })

    await tookTablets(app, 'vitamin_b3', 1000, { days: 1, form: 'nicotinamide' })
    await tookTablets(app, 'vitamin_b3', 5, { days: 1, form: 'nicotinic acid' })
    // 1000 of 900 is not fine, 5 of 10 is
    expect(await about('vitamin_b3')).toMatchObject({ ul: 900, status: 'high', judged: { towardsUl: 1000 } })
  })

  it('zinc counts food and tablets together', async () => {
    await person(MAN)
    await ateFor(app, { energy: 2200, zinc: 12 }, { days: 7 })
    expect(await about('zinc')).toMatchObject({ ul: 25, status: 'good' })
    await tookTablets(app, 'zinc', 15, { days: 7, form: null })
    expect(await about('zinc')).toMatchObject({ avg: 27, avgFood: 12, avgSupp: 15, status: 'high' })
  })
})
