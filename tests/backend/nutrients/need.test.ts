import { describe, expect } from 'vitest'
import { type NutrientItem, type NutrientNeeds, nutrients } from '@/shared/schemas/nutrients/nutrients'
import { profile, type ProfileInput } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import type { DriCode } from '@/shared/enums/nutrients'
import { ateFor, END, MAN_PROFILE } from '../../plugins/builders/nutrientDays'
import { person, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'needs',
    ({ app }) =>
      (): Promise<NutrientNeeds> =>
        app.ask(nutrients.needs, { query: { date: END } }),
  )
  .extend('need', ({ needs }) => async (...codes: DriCode[]): Promise<(number | undefined)[]> => {
    const all = await needs()
    return codes.map((code) => all[code])
  })
  .extend('about', ({ app }) => async (code: DriCode): Promise<NutrientItem | undefined> => {
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    return items.find((item) => item.code === code)
  })
  .extend('sets', ({ app }) => async (settings: NonNullable<ProfileInput['settings']>): Promise<void> => {
    await app.ask(profile.change, { body: { settings } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person needs of a nutrient', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that of an adult between the sexes until they say who they are, and of their age from then', async ({
    app,
    need,
    about,
    sets,
  }) => {
    const id = await person({ sex: null, birthYear: null, heightCm: null })
    const report = await app.ask(nutrients.report, { query: { from: END, to: END } })
    const missing = ['sex', 'birthYear', 'heightCm', 'weight']
    expect(report).toMatchObject({ sex: 'other', age: 30, missing })
    expect(await need('iron', 'vitamin_b1')).toEqual([13.5, 0.84])

    const girl = { sex: 'female', birthYear: 2011, heightCm: null } as const
    await person(girl)
    expect(await need('iron', 'calcium', 'caffeine')).toEqual([13, 1150, 181])
    await weighed(id, '2026-10-01', 50)
    expect(await need('caffeine'), '3 mg a kg, as they weigh').toEqual([150])
    await person({ ...girl, birthYear: 1975 })
    expect(await need('iron', 'calcium', 'caffeine')).toEqual([11, 950, 400])
    await sets({ nutrientSystem: 'dri' })
    expect(await need('iron', 'calcium', 'vitamin_d'), 'in the other table').toEqual([8, 1200, 15])
    expect((await about('calcium'))?.ul).toBe(2000)
    await person({ ...girl, birthYear: 1955 })
    expect(await need('vitamin_d')).toEqual([20])
    expect((await about('phosphorus'))?.ul).toBe(3000)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes with a child, and the limit of coffee too', async ({ app, need, about, sets }) => {
    await person({ ...MAN_PROFILE, sex: 'female', lifeStage: 'pregnant2' })
    await ateFor(app, { energy: 2200, caffeine: 250 }, { days: 1, name: 'Coffee' })
    expect(await need('vitamin_b9', 'iodine', 'caffeine')).toEqual([600, 200, 200])
    expect(await about('caffeine')).toMatchObject({ status: 'high', system: 'efsa' })
    await sets({ nutrientSystem: 'dri' })
    expect(await need('iron', 'iodine', 'caffeine')).toEqual([27, 220, 200])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the number they chose over both tables, until they take it back', async ({ app, need, about, sets }) => {
    await person(MAN_PROFILE)
    await ateFor(app, { energy: 2200, iron: 5 }, { days: 14 })
    const ofTheTable = { reference: 11, own: false, status: 'low' }
    expect(await about('iron')).toMatchObject(ofTheTable)
    await sets({ nutrientRefs: { iron: 5 } })
    const chosen = { reference: 5, own: true, status: 'good' }
    expect(await about('iron')).toMatchObject({ ...chosen, standard: 11 })
    expect(await need('iron')).toEqual([5])
    await sets({ nutrientSystem: 'dri' })
    expect(await about('iron')).toMatchObject({ ...chosen, standard: 8 })
    await sets({ nutrientRefs: {}, nutrientSystem: 'efsa' })
    expect(await about('iron')).toMatchObject(ofTheTable)
    const wrong = { 'of no nutrient': { gold: 1 }, 'under nothing': { iron: -1 } }
    for (const [what, nutrientRefs] of Object.entries(wrong))
      expect
        .soft(await app.refusal(profile.change, { body: { settings: { nutrientRefs } } }), what)
        .toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes with the energy they burn, that of a label until it is known, and is one on every page', async ({
    app,
    needs,
    need,
  }) => {
    const id = await person(MAN_PROFILE)
    const [unknown = NaN] = await need('vitamin_b3')
    expect(unknown, '1.6 mg for each of 8.37 MJ').toBeCloseTo(13.4, 1)
    await person({ ...MAN_PROFILE, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    const [known = NaN] = await need('vitamin_b3')
    expect(known).toBeGreaterThan(20)
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    expect(Object.fromEntries(items.map(({ code, reference }) => [code, reference]))).toEqual(await needs())
    expect(await app.refusal(nutrients.needs, { query: { date: 'today' } })).toBe('invalid_input')
  })
})
