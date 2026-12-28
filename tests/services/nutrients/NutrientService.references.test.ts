import { describe, expect, it } from 'vitest'
import { type NutrientItem, type NutrientReport, nutrients } from '@/contracts/nutrients'
import { profile } from '@/contracts/profile'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { ateFor, END, MAN } from '../../builders/nutrientDays'
import { person, weighed } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

describe('whose reference it is', () => {
  const app = openApp()
  const report = (): Promise<NutrientReport> =>
    app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
  const about = async (code: DriCode): Promise<NutrientItem | undefined> =>
    (await report()).items.find((item) => item.code === code)
  const settings = (sent: object): Promise<unknown> => app.ask(profile.change, { body: { settings: sent } })
  const refs = async (...codes: DriCode[]): Promise<(number | undefined)[]> => {
    const { items } = await report()
    return codes.map((code) => items.find((item) => item.code === code)?.reference)
  }

  it('no facts about the person: an adult between the two sexes, and what is missing', async () => {
    await person({ sex: null, birthYear: null, heightCm: null })
    expect(await report()).toMatchObject({
      sex: 'other',
      age: 30,
      missing: ['sex', 'birthYear', 'heightCm', 'weight'],
    })
    expect(await refs('iron', 'vitamin_b1')).toEqual([13.5, 0.84])
  })

  it('age 15, 51 and 71', async () => {
    const id = await person({ sex: 'female', birthYear: 2011, heightCm: null })
    expect(await refs('iron', 'calcium', 'caffeine')).toEqual([13, 1150, 181])
    await weighed(id, '2026-10-01', 50)
    expect(await refs('caffeine')).toEqual([150])
    await person({ sex: 'female', birthYear: 1975, heightCm: null })
    expect(await refs('iron', 'calcium', 'caffeine')).toEqual([11, 950, 400])
    await settings({ nutrientSystem: 'dri' })
    expect(await refs('iron', 'calcium', 'vitamin_d')).toEqual([8, 1200, 15])
    expect((await about('calcium'))?.ul).toBe(2000)
    await person({ sex: 'female', birthYear: 1955, heightCm: null })
    expect(await refs('vitamin_d')).toEqual([20])
    expect((await about('phosphorus'))?.ul).toBe(3000)
  })

  it('pregnancy changes the values and the caffeine limit, in both tables', async () => {
    await person({ ...MAN, sex: 'female', lifeStage: 'pregnant2' })
    await ateFor(app, { energy: 2200, caffeine: 250 }, { days: 1, name: 'Coffee' })
    expect(await refs('vitamin_b9', 'iodine', 'caffeine')).toEqual([600, 200, 200])
    expect(await about('caffeine')).toMatchObject({ status: 'high', system: 'efsa' })
    await settings({ nutrientSystem: 'dri' })
    expect(await refs('iron', 'iodine', 'caffeine')).toEqual([27, 220, 200])
  })

  it('your own number wins over both tables until you take it back', async () => {
    await person(MAN)
    await ateFor(app, { energy: 2200, iron: 5 }, { days: 14 })
    expect(await about('iron')).toMatchObject({ reference: 11, own: false, status: 'low' })
    await settings({ nutrientRefs: { iron: 5 } })
    expect(await about('iron')).toMatchObject({ reference: 5, standard: 11, own: true, status: 'good' })
    await settings({ nutrientSystem: 'dri' })
    expect(await about('iron')).toMatchObject({ reference: 5, standard: 8, own: true, status: 'good' })
    await settings({ nutrientRefs: {}, nutrientSystem: 'efsa' })
    expect(await about('iron')).toMatchObject({ reference: 11, own: false, status: 'low' })
  })

  it.each([{ gold: 1 }, { iron: -1 }])('an own number of %j is refused', async (nutrientRefs) => {
    expect(await app.refusal(profile.change, { body: { settings: { nutrientRefs } } })).toBe('invalid_input')
  })
})
