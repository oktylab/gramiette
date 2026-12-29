import { beforeEach, describe, expect, vi } from 'vitest'
import { reminders } from '@/contracts/reminders'
import { readings } from '@/contracts/readings'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { energy } from '@/contracts/energy'
import { profile, type User } from '@/contracts/profile'
import { openScope } from '@/entrypoints/api/database'
import { OlderSettingsService } from '@/services/profile/OlderSettingsService'
import { it as base } from '../../plugins/it'
import { phoneWith } from '../../plugins/rawRows'

/**
 * `today`; `fromDri`: the settings of who chose the DRI equations; `convert()`: what the start of the app does;
 * `phoneOf(facts, kg, settings)`: a phone of an older version after it, of a woman of 40, 165 cm and 60 kg who sits;
 * `user()`: who the app then knows; `burn()`: its first guess
 */
const it = base
  .extend('today', '2026-12-28')
  .extend('fromDri', { energyModel: { startFrom: 'dri2023', resting: 'mifflin' } })
  .extend('convert', () => async (): Promise<void> => (await openScope()).use(OlderSettingsService).convert())
  .extend(
    'phoneOf',
    ({ today, fromDri, convert }) =>
      async (facts: object, kg: number | null = 60, settings: object = fromDri): Promise<void> => {
        // at rest 600 + 1031.25 - 200 - 161 = 1270 kcal, and by the DRI 584.90 - 7.01 x 40 + 5.72 x 165 + 11.71 x 60 = 1951
        const woman = { sex: 'female', birth_year: 1986, height_cm: 165, everyday: 'sitting', training_days: 0 }
        const id = '00000000-0000-4000-8000-000000000001'
        await phoneWith(async (add) => {
          await add('profiles', { id, ...woman, ...facts, settings })
          if (kg) await add('body_readings', { user_id: id, date: today, kind: 'weight', value: kg })
        })
        await convert()
      },
  )
  .extend(
    'user',
    ({ app }) =>
      async (): Promise<User> =>
        (await app.ask(profile.get, {})).user,
  )
  .extend('burn', ({ app, today }) => async (): Promise<number | null> => {
    const state = await app.ask(energy.get, { query: { date: today } })
    return state.ready ? state.burn.guess : null
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('convert', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T12:00:00') }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a burn from the DRI equations stays the same as a factor of the person, and the choice is gone', async ({
    phoneOf,
    user,
    burn,
  }) => {
    await phoneOf({})
    const { activityFactor, settings } = await user()
    expect(activityFactor).toBeCloseTo(1950.9 / 1270, 4)
    expect(settings.energyModel).toEqual({ resting: 'mifflin' })
    expect(await burn()).toBe(1951)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that burn stays the same over a resting energy from a lab', async ({ phoneOf, user, burn }) => {
    await phoneOf({ measured_resting_kcal: 1200 })
    expect((await user()).activityFactor).toBeCloseTo(1950.9 / 1200, 4)
    expect(await burn()).toBe(1951)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that burn was never there without a weight, or for somebody too young for the equations', async ({
    app,
    today,
    phoneOf,
    user,
    burn,
  }) => {
    await phoneOf({}, null)
    expect(await user()).toMatchObject({ activityFactor: null, settings: { energyModel: { resting: 'mifflin' } } })
    await app.ask(readings.save, { body: { date: today, kind: 'weight', value: 60 } })
    expect(await burn()).toBe(1905) // 1270 x 1.5, the level of who sits
    await phoneOf({ birth_year: 2010 })
    expect((await user()).activityFactor).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that burn is looked for at every start, and does not come back once the factor was taken away', async ({
    app,
    convert,
    phoneOf,
    user,
  }) => {
    await phoneOf({})
    await app.ask(profile.change, { body: { activityFactor: null } })
    await convert()
    expect((await user()).activityFactor).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that burn stays the same in a file with the data, too', async ({ app, fromDri, phoneOf, user, burn }) => {
    await phoneOf({})
    const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    const { activityFactor: _unknownThen, ...known } = file.profile
    await app.ask(profile.change, { body: { activityFactor: null } })
    await app.ask(dataFiles.import, { body: { ...file, profile: { ...known, settings: fromDri } } })
    expect(await burn()).toBe(1951)
    expect((await user()).settings.energyModel).toEqual({ resting: 'mifflin' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('training days become an amount for each weekday, on the phone and in a file', async ({ app, phoneOf, user }) => {
    const settings = { dayTargets: { enabled: true, source: 'weekdays', weekdays: [2, 6], extraKcal: 300 } }
    await phoneOf({ training_days: 5 }, 60, settings)
    // 2 x 300 over 5 days
    const week = { trainingDays: 2, settings: { weekdayKcal: [-120, -120, 300, -120, -120, -120, 300] } }
    expect(await user()).toMatchObject(week)

    const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    await app.ask(profile.change, { body: { trainingDays: 0, settings: { weekdayKcal: null } } })
    await app.ask(dataFiles.import, { body: { ...file, profile: { ...file.profile, settings } } })
    expect(await user()).toMatchObject(week)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a week that was changed since is not made again', async ({ app, convert, phoneOf, user }) => {
    await phoneOf({}, 60, { dayTargets: { enabled: true, source: 'weekdays', weekdays: [2], extraKcal: 300 } })
    await app.ask(profile.change, { body: { settings: { weekdayKcal: null } } })
    await convert()
    expect((await user()).settings.weekdayKcal).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reminders that went are none, and what the quiet hours silenced is off', async ({ app, phoneOf, user }) => {
    const settings = {
      logReminder: { enabled: true, time: '20:00' },
      proteinNudge: { enabled: true, time: '19:00' },
      weeklySummary: true,
      quietHours: { enabled: true, from: '22:00', to: '07:00' },
      mealReminders: { dinner: { enabled: true, time: '22:30' } },
    }
    await phoneOf({}, 60, settings)
    expect(await app.ask(reminders.list, {})).toEqual({ items: [] })
    expect((await user()).settings.mealReminders).toEqual({ dinner: { enabled: false, time: '22:30' } })
  })
})
