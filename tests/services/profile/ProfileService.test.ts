import { describe, expect, it } from 'vitest'
import { readings } from '@/contracts/readings'
import { profile, type ProfileInput, type User } from '@/contracts/profile'
import { EVERYDAY } from '@/domain/person'
import { openScope } from '@/entrypoints/api/database'
import { ProfileService } from '@/services/profile/ProfileService'
import { weighed } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

describe('ProfileService', () => {
  const app = openApp()

  const read = async (): Promise<User> => (await app.ask(profile.get, {})).user

  const change = async (body: ProfileInput): Promise<User> => (await app.ask(profile.change, { body })).user

  const namesOf = ({ settings }: User): string[] => settings.mealSlots.map(({ name }) => name)

  it('is there from the first call, once, with no facts filled in', async () => {
    const scope = await openScope()
    const all = await Promise.all(Array.from({ length: 5 }, () => scope.use(ProfileService).get()))
    expect(new Set(all.map(({ id }) => id)).size).toBe(1)
    const user = await read()
    expect(user).toMatchObject({
      sex: null,
      birthYear: null,
      heightCm: null,
      everyday: null,
      trainingDays: null,
      locale: 'en',
      lifeStage: 'none',
    })
    expect(user.settings.mealSlots.map(({ id }) => id)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks'])
  })

  it('keeps what was not sent, in the facts and in the settings', async () => {
    await change({ sex: 'female', birthYear: 1995, heightCm: 168 })
    expect(await change({ heightCm: 169, settings: { dayStartHour: 4 } })).toMatchObject({
      sex: 'female',
      birthYear: 1995,
      heightCm: 169,
    })
    expect((await change({ settings: { weeklySummary: true } })).settings).toMatchObject({
      dayStartHour: 4,
      weeklySummary: true,
    })
  })

  it('of two changes at once both stay', async () => {
    await read()
    await Promise.all([change({ settings: { dayStartHour: 4 } }), change({ settings: { weekStart: 'sunday' } })])
    expect((await read()).settings).toMatchObject({ dayStartHour: 4, weekStart: 'sunday' })
  })

  it('the meal names the app gave follow the language, own names stay', async () => {
    const { settings } = await read()
    const mealSlots = settings.mealSlots.map((meal) => (meal.id === 'snacks' ? { ...meal, name: 'Bits' } : meal))
    await change({ settings: { mealSlots } })
    expect(namesOf(await change({ locale: 'fr' }))).toEqual(['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Bits'])
    expect(namesOf(await change({ locale: 'en' }))).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Bits'])
  })

  it('takes every kind of everyday, up to hard work all day', async () => {
    for (const everyday of [...EVERYDAY, null]) expect((await change({ everyday })).everyday).toBe(everyday)
  })

  it('keeps which reference tables to use', async () => {
    expect((await change({ settings: { nutrientSystem: 'dri' } })).settings.nutrientSystem).toBe('dri')
  })

  it('keeps the percentages per meal and the allergens to warn about', async () => {
    const mealSplit = { enabled: true, pct: { breakfast: 25, lunch: 35, dinner: 30, snacks: 10 } }
    const { settings } = await change({ settings: { mealSplit, allergens: ['milk', 'nuts'] } })
    expect(settings).toMatchObject({ mealSplit, allergens: ['milk', 'nuts'] })
  })

  it.each([
    { email: 'a@b.c' },
    { locale: 'de' },
    { heightCm: 20 },
    { settings: { checkIn: {} } },
    { settings: { nutrientSystem: 'rda' } },
    { settings: { mealSplit: { enabled: true, pct: { lunch: 140 } } } },
    { settings: { mealSplit: { enabled: true, pct: { lunch: 12.5 } } } },
    { settings: { allergens: ['kryptonite'] } },
  ])('refuses what it does not know: %o', async (body) => {
    expect(await app.refusal(profile.change, { body })).toBe('invalid_input')
  })

  it('erasing leaves nothing', async () => {
    const { id } = await change({ sex: 'female', heightCm: 168 })
    await weighed(id, '2026-10-05', 60)
    await app.ask(profile.erase, {})
    expect(await read()).toMatchObject({ sex: null, heightCm: null })
    expect(await app.ask(readings.list, { query: { from: '2026-10-01', to: '2026-10-31', kind: 'weight' } })).toEqual({
      items: [],
    })
  })
})
