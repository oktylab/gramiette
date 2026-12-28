import { describe, expect, it } from 'vitest'
import { APP_SETTINGS, type UserSettings } from '@/config/settings/app'
import { profile } from '@/contracts/profile'
import { openScope } from '@/entrypoints/api/database'
import { profiles } from '@/models/profiles'
import { person } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

// Another value for each; a new setting without one here does not pass the type check.
const OTHER: { [Key in keyof UserSettings]: UserSettings[Key] } = {
  mealSlots: [{ id: 'one', name: 'One meal', from: '11:30' }],
  dayStartHour: 4,
  weekStart: 'sunday',
  glassSmall: 200,
  glassLarge: 750,
  mealSplit: { enabled: true, pct: { breakfast: 30, lunch: 70 } },
  dayTargets: { enabled: true, source: 'custom', weekdays: [2], extraKcal: 300, perDay: [0, 100, 0, -100, 0, 0, 0] },
  daySwaps: { '2026-12-01': 'rest' },
  energyModel: { floorMale: 1600 },
  nutrientSystem: 'dri',
  nutrientRefs: { iron: 20 },
  waterReminders: { enabled: true, from: '08:00', to: '20:00', everyMin: 60 },
  supplementReminders: true,
  logReminder: { enabled: true, time: '21:00' },
  mealReminders: { lunch: { enabled: true, time: '12:00' } },
  weighInReminder: { enabled: true, time: '06:30' },
  proteinNudge: { enabled: true, time: '18:00' },
  weeklySummary: true,
  quietHours: { enabled: true, from: '23:00', to: '06:00' },
  add: { order: 'latest', keyboard: true },
  offCountry: 'FR',
  foodSources: { usda: false },
  allergens: ['milk'],
  accent: 'iris',
  today: { order: ['meals'], hidden: ['week'] },
  stats: { order: ['energy'], hidden: ['weight'] },
  overview: { tiles: ['fibre'], more: ['iron'], compact: false },
  showMicronutrients: ['iron'],
  onboarded: true,
  healthSkip: ['weight:2026-12-01'],
}

describe('every setting', () => {
  const app = openApp()
  const { defaults, checks, keys } = APP_SETTINGS
  const wrong = { not: ['this'] }

  // written as it stands, also what nobody may send
  const store = (settings: object): Promise<string> => person({ settings })

  const stored = async (): Promise<unknown> => {
    const rows = await (await openScope()).db.select().from(profiles)
    return rows.at(0)?.settings
  }

  const read = async (): Promise<UserSettings> => (await app.ask(profile.get, {})).user.settings

  const change = (settings: object): Promise<unknown> => app.ask(profile.change, { body: { settings } })

  const refusal = (settings: object): Promise<string> => app.refusal(profile.change, { body: { settings } })

  it.each(keys)('%s: changed, kept, and back at its default without a trace', async (key) => {
    const want = checks[key]?.parse(OTHER[key])
    expect(want).not.toEqual(defaults[key])
    await store({})
    await change({ [key]: OTHER[key] })
    expect(await read()).toEqual({ ...defaults, [key]: want })
    expect(await stored()).toEqual({ [key]: want })

    await change({ [key]: defaults[key] })
    expect(await stored()).toEqual({})
  })

  it.each(keys)('%s: something impossible is refused, and falls back when it is stored', async (key) => {
    expect(await refusal({ [key]: wrong })).toBe('invalid_input')
    await store({ weeklySummary: true, [key]: wrong })
    expect(await read()).toEqual({ ...defaults, weeklySummary: key !== 'weeklySummary' })
  })

  it('one that nobody knows is refused, and ignored when it is stored', async () => {
    expect(await refusal({ rings: [] })).toBe('invalid_input')
    expect(await refusal({ foodSources: { gold: true } })).toBe('invalid_input')
    await store({ rings: [], dayStartHour: 3 })
    expect(await read()).toEqual({ ...defaults, dayStartHour: 3 })
  })

  it('of a list or a table only the broken part falls back: an allergen is not forgotten', async () => {
    await store({
      allergens: ['milk', 'moonstone'],
      foodSources: { usda: false, atlantis: true, off: 'yes' },
      // palSitting was a setting once
      energyModel: { floorMale: 1600, palSitting: 1.55 },
    })
    const settings = await read()
    expect(settings.allergens).toEqual(['milk'])
    expect(settings.foodSources).toEqual({ usda: false })
    expect(settings.energyModel).toEqual({ floorMale: 1600 })
  })

  it('two meals with one id are refused', async () => {
    const mealSlots = ['A', 'B'].map((name) => ({ id: 'a', name }))
    expect(await refusal({ mealSlots })).toBe('invalid_input')
  })

  it.each([
    { lunch: { enabled: true, time: '25:00' } },
    { lunch: { enabled: true } },
    { 'My Lunch': { enabled: true, time: '12:00' } },
    true,
  ])('meal reminders with a time or a shape that is none are refused: %o', async (mealReminders) => {
    expect(await refusal({ mealReminders })).toBe('invalid_input')
  })
})
