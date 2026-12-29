import { describe, expect } from 'vitest'
import { readings } from '@/contracts/readings'
import { profile, type ProfileInput, type User } from '@/contracts/profile'
import { EVERYDAY } from '@/domain/person'
import { openScope } from '@/entrypoints/api/database'
import { ProfileService } from '@/services/profile/ProfileService'
import { weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/** `user()`: who the app knows; `change(body)`: them after it */
const it = base
  .extend(
    'user',
    ({ app }) =>
      async (): Promise<User> =>
        (await app.ask(profile.get, {})).user,
  )
  .extend('change', ({ app }) => async (body: ProfileInput): Promise<User> => {
    return (await app.ask(profile.change, { body })).user
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is there from the first call, once, with no facts filled in', async ({ user }) => {
    const scope = await openScope()
    const all = await Promise.all(Array.from({ length: 5 }, () => scope.use(ProfileService).get()))
    expect(new Set(all.map(({ id }) => id)).size).toBe(1)
    const mina = await user()
    expect(mina).toMatchObject({
      sex: null,
      birthYear: null,
      heightCm: null,
      everyday: null,
      trainingDays: null,
      locale: 'en',
      lifeStage: 'none',
    })
    expect(mina.settings.mealSlots.map(({ id }) => id)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what was not sent, in the facts and in the settings', async ({ change }) => {
    await change({ sex: 'female', birthYear: 1995, heightCm: 168 })
    expect(await change({ heightCm: 169, settings: { dayStartHour: 4 } })).toMatchObject({
      sex: 'female',
      birthYear: 1995,
      heightCm: 169,
    })
    expect((await change({ settings: { onboarded: true } })).settings).toMatchObject({
      dayStartHour: 4,
      onboarded: true,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of two changes at once both stay', async ({ user, change }) => {
    await user()
    await Promise.all([change({ settings: { dayStartHour: 4 } }), change({ settings: { weekStart: 'sunday' } })])
    expect((await user()).settings).toMatchObject({ dayStartHour: 4, weekStart: 'sunday' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the meal names the app gave follow the language, own names stay', async ({ user, change }) => {
    const namesOf = ({ settings }: User): string[] => settings.mealSlots.map(({ name }) => name)
    const { settings } = await user()
    const mealSlots = settings.mealSlots.map((meal) => (meal.id === 'snacks' ? { ...meal, name: 'Bits' } : meal))
    await change({ settings: { mealSlots } })
    expect(namesOf(await change({ locale: 'fr' }))).toEqual(['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Bits'])
    expect(namesOf(await change({ locale: 'en' }))).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Bits'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes every kind of everyday, up to hard work all day', async ({ change }) => {
    for (const everyday of [...EVERYDAY, null]) expect((await change({ everyday })).everyday).toBe(everyday)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps which reference tables to use', async ({ change }) => {
    expect((await change({ settings: { nutrientSystem: 'dri' } })).settings.nutrientSystem).toBe('dri')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the numbers somebody typed and the allergens to warn about', async ({ change }) => {
    const ownTargets = { protein: 150, water: 2500 }
    const { settings } = await change({ settings: { ownTargets, allergens: ['milk', 'nuts'] } })
    expect(settings).toMatchObject({ ownTargets, allergens: ['milk', 'nuts'] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { email: 'a@b.c' },
    { locale: 'de' },
    { heightCm: 20 },
    { settings: { checkIn: {} } },
    { settings: { nutrientSystem: 'rda' } },
    { settings: { ownTargets: { protein: -1 } } },
    { settings: { ownTargets: { energy: 2000 } } },
    { settings: { allergens: ['kryptonite'] } },
  ])('refuses what it does not know: %o', async (body, { app }) => {
    expect(await app.refusal(profile.change, { body })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('erase', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('erasing leaves nothing', async ({ app, user, change }) => {
    const { id } = await change({ sex: 'female', heightCm: 168 })
    await weighed(id, '2026-10-05', 60)
    await app.ask(profile.erase, {})
    expect(await user()).toMatchObject({ sex: null, heightCm: null })
    expect(await app.ask(readings.list, { query: { from: '2026-10-01', to: '2026-10-31', kind: 'weight' } })).toEqual({
      items: [],
    })
  })
})
