import { describe, expect } from 'vitest'
import { profile, type ProfileInput, type User } from '@/shared/schemas/profile/profile'
import { readings } from '@/shared/schemas/body/readings'
import { it as base } from '../../plugins/it'
import { weighed } from '../../plugins/builders/pastWeeks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'user',
    ({ app }) =>
      async (): Promise<User> =>
        (await app.ask(profile.get, {})).item,
  )
  .extend('change', ({ app }) => async (body: ProfileInput): Promise<User> => {
    return (await app.ask(profile.change, { body })).item
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the person of a phone', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is there from the first moment, once, and keeps what is told bit by bit until it is erased', async ({
    app,
    user,
    change,
  }) => {
    const all = await Promise.all(Array.from({ length: 5 }, () => user()))
    expect(new Set(all.map(({ id }) => id)).size, 'asked for five times at once').toBe(1)
    const nobody = { sex: null, birthYear: null, heightCm: null, everyday: null, trainingDays: null }
    const start = await user()
    expect(start).toMatchObject({ ...nobody, locale: 'en', lifeStage: 'none' })
    expect(start.settings.mealSlots.map(({ id }) => id)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks'])

    const { id } = await change({ sex: 'female', birthYear: 1995, heightCm: 168 })
    await change({ heightCm: 169, settings: { nutrientSystem: 'dri' } })
    await Promise.all([change({ settings: { dayStartHour: 4 } }), change({ settings: { weekStart: 'sunday' } })])
    const told = await user()
    expect(told).toMatchObject({ sex: 'female', birthYear: 1995, heightCm: 169 })
    const both = { nutrientSystem: 'dri', dayStartHour: 4, weekStart: 'sunday' }
    expect(told.settings, 'of two changes at once both stay').toMatchObject(both)

    await weighed(id, '2026-10-05', 60)
    await app.ask(profile.remove, {})
    expect(await user()).toMatchObject({ ...nobody, settings: start.settings })
    const query = { from: '2026-10-01', to: '2026-10-31', kind: 'weight' } as const
    expect(await app.ask(readings.list, { query })).toEqual({ items: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has meals that follow the language, unless they were named by hand', async ({ user, change }) => {
    const namesOf = ({ settings }: User): string[] => settings.mealSlots.map(({ name }) => name)
    const { mealSlots } = (await user()).settings
    const own = mealSlots.map((meal) => (meal.id === 'snacks' ? { ...meal, name: 'Bits' } : meal))
    await change({ settings: { mealSlots: own } })
    expect(namesOf(await change({ locale: 'fr' }))).toEqual(['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Bits'])
    expect(namesOf(await change({ locale: 'en' }))).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Bits'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told nothing that cannot be', async ({ app, user }) => {
    const before = await user()
    const wrong = {
      'a field nobody knows': { email: 'a@b.c' },
      'a language there is not': { locale: 'de' },
      '20 cm': { heightCm: 20 },
      'eight trainings a week': { trainingDays: 8 },
      'a target under nothing': { settings: { ownTargets: { protein: -1 } } },
      'calories as an own gram': { settings: { ownTargets: { energy: 2000 } } },
    }
    for (const [what, body] of Object.entries(wrong))
      expect.soft(await app.refusal(profile.change, { body }), what).toBe('invalid_input')
    expect(await user()).toEqual(before)
  })
})
