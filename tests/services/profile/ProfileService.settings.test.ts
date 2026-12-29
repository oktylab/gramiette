import { describe, expect } from 'vitest'
import { APP_SETTINGS, type UserSettings } from '@/config/settings/app'
import { profile } from '@/contracts/profile'
import { openScope } from '@/entrypoints/api/database'
import { profiles } from '@/models/profiles'
import { person } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/**
 * `others`: another value for each setting, and one without a value here does not pass the type check;
 * `change(settings)`; `refusal(settings)`: the code of it; `settings()`: what the app says of them; `kept()`: what
 * stands in the database, where `store(settings)` writes them as they are, also what nobody may send
 */
const it = base
  .extend('others', {
    mealSlots: [{ id: 'one', name: 'One meal', from: '11:30' }],
    dayStartHour: 4,
    weekStart: 'sunday',
    glassSmall: 200,
    glassLarge: 750,
    ownTargets: { protein: 150 },
    weekdayKcal: [0, 100, 0, -100, 0, 0, 0],
    energyModel: { fatPerKg: 1 },
    nutrientSystem: 'dri',
    nutrientRefs: { iron: 20 },
    waterReminders: { enabled: true, from: '08:00', to: '20:00', everyMin: 60 },
    mealReminders: { lunch: { enabled: true, time: '12:00' } },
    weighInReminder: { enabled: true, time: '06:30' },
    offCountry: 'FR',
    foodSources: { usda: false },
    allergens: ['milk'],
    accent: 'iris',
    today: { order: ['meals'], hidden: ['week'] },
    overview: { tiles: ['fibre'], more: ['iron'], compact: false },
    showMicronutrients: ['iron'],
    onboarded: true,
    healthSkip: ['weight:2026-12-01'],
  } satisfies { [Key in keyof UserSettings]: UserSettings[Key] })
  .extend('change', ({ app }) => (settings: object): Promise<unknown> => {
    return app.ask(profile.change, { body: { settings } })
  })
  .extend('refusal', ({ app }) => (settings: object): Promise<string> => {
    return app.refusal(profile.change, { body: { settings } })
  })
  .extend(
    'settings',
    ({ app }) =>
      async (): Promise<UserSettings> =>
        (await app.ask(profile.get, {})).user.settings,
  )
  .extend(
    'store',
    ({ app: _app }) =>
      (settings: object): Promise<string> =>
        person({ settings }),
  )
  .extend('kept', () => async (): Promise<unknown> => {
    const rows = await (await openScope()).db.select().from(profiles)
    return rows.at(0)?.settings
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, every setting', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(APP_SETTINGS.keys)(
    '%s: changed, kept, and back at its default without a trace',
    async (key, { others, change, settings, store, kept }) => {
      const { checks, defaults } = APP_SETTINGS
      const want = checks[key]?.parse(others[key])
      expect(want).not.toEqual(defaults[key])
      await store({})
      await change({ [key]: others[key] })
      expect(await settings()).toEqual({ ...defaults, [key]: want })
      expect(await kept()).toEqual({ [key]: want })

      await change({ [key]: defaults[key] })
      expect(await kept()).toEqual({})
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(APP_SETTINGS.keys)(
    '%s: something impossible is refused, and falls back when it is stored',
    async (key, { refusal, settings, store }) => {
      const { defaults } = APP_SETTINGS
      expect(await refusal({ [key]: { not: ['this'] } })).toBe('invalid_input')
      await store({ onboarded: true, [key]: { not: ['this'] } })
      expect(await settings()).toEqual({ ...defaults, onboarded: key !== 'onboarded' })
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, a setting that cannot be', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one that nobody knows is refused, and ignored when it is stored', async ({ refusal, settings, store }) => {
    const { defaults } = APP_SETTINGS
    expect(await refusal({ rings: [] })).toBe('invalid_input')
    expect(await refusal({ foodSources: { gold: true } })).toBe('invalid_input')
    await store({ rings: [], dayStartHour: 3 })
    expect(await settings()).toEqual({ ...defaults, dayStartHour: 3 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('two meals with one id are refused', async ({ refusal }) => {
    const mealSlots = ['A', 'B'].map((name) => ({ id: 'a', name }))
    expect(await refusal({ mealSlots })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { lunch: { enabled: true, time: '25:00' } },
    { lunch: { enabled: true } },
    { 'My Lunch': { enabled: true, time: '12:00' } },
    true,
  ])('meal reminders with a time or a shape that is none are refused: %o', async (mealReminders, { refusal }) => {
    expect(await refusal({ mealReminders })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['QQ', 'switzerland'])('the made-up country %s is refused', async (offCountry, { refusal }) => {
    expect(await refusal({ offCountry })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, a stored setting that is broken in part', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of a list or a table only the broken part falls back: an allergen is not forgotten', async ({
    settings,
    store,
  }) => {
    await store({
      allergens: ['milk', 'moonstone'],
      foodSources: { usda: false, atlantis: true, off: 'yes' },
      // floorMale was a setting once
      energyModel: { fatPerKg: 1, floorMale: 1600 },
    })
    const { allergens, foodSources, energyModel } = await settings()
    expect(allergens).toEqual(['milk'])
    expect(foodSources).toEqual({ usda: false })
    expect(energyModel).toEqual({ fatPerKg: 1 })
  })
})
