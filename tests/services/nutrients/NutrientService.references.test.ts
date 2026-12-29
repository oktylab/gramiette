import { describe, expect } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { profile, type ProfileInput } from '@/contracts/profile'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { ateFor, END, MAN_PROFILE } from '../../plugins/builders/nutrientDays'
import { person, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/**
 * `report()`: of the week up to END; `about(code)`: what it says of a nutrient; `refs(...codes)`: the reference of each;
 * `settings(sent)`: the person changes these
 */
const it = base
  .extend(
    'report',
    ({ app }) =>
      () =>
        app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } }),
  )
  .extend(
    'about',
    ({ report }) =>
      async (code: DriCode) =>
        (await report()).items.find((item) => item.code === code),
  )
  .extend('refs', ({ report }) => async (...codes: DriCode[]) => {
    const { items } = await report()
    return codes.map((code) => items.find((item) => item.code === code)?.reference)
  })
  .extend(
    'settings',
    ({ app }) =>
      (sent: ProfileInput['settings']) =>
        app.ask(profile.change, { body: { settings: sent } }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('report, whose reference it is', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('no facts about the person: an adult between the two sexes, and what is missing', async ({ report, refs }) => {
    await person({ sex: null, birthYear: null, heightCm: null })
    expect(await report()).toMatchObject({
      sex: 'other',
      age: 30,
      missing: ['sex', 'birthYear', 'heightCm', 'weight'],
    })
    expect(await refs('iron', 'vitamin_b1')).toEqual([13.5, 0.84])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('age 15, 51 and 71', async ({ about, refs, settings }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('pregnancy changes the values and the caffeine limit, in both tables', async ({ app, about, refs, settings }) => {
    await person({ ...MAN_PROFILE, sex: 'female', lifeStage: 'pregnant2' })
    await ateFor(app, { energy: 2200, caffeine: 250 }, { days: 1, name: 'Coffee' })
    expect(await refs('vitamin_b9', 'iodine', 'caffeine')).toEqual([600, 200, 200])
    expect(await about('caffeine')).toMatchObject({ status: 'high', system: 'efsa' })
    await settings({ nutrientSystem: 'dri' })
    expect(await refs('iron', 'iodine', 'caffeine')).toEqual([27, 220, 200])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('your own number wins over both tables until you take it back', async ({ app, about, settings }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 2200, iron: 5 }, { days: 14 })
    expect(await about('iron')).toMatchObject({ reference: 11, own: false, status: 'low' })
    await settings({ nutrientRefs: { iron: 5 } })
    expect(await about('iron')).toMatchObject({ reference: 5, standard: 11, own: true, status: 'good' })
    await settings({ nutrientSystem: 'dri' })
    expect(await about('iron')).toMatchObject({ reference: 5, standard: 8, own: true, status: 'good' })
    await settings({ nutrientRefs: {}, nutrientSystem: 'efsa' })
    expect(await about('iron')).toMatchObject({ reference: 11, own: false, status: 'low' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([{ gold: 1 }, { iron: -1 }])('an own number of %j is refused', async (nutrientRefs, { app }) => {
    expect(await app.refusal(profile.change, { body: { settings: { nutrientRefs } } })).toBe('invalid_input')
  })
})
