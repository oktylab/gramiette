import { describe, expect, vi } from 'vitest'
import { reminders } from '@/contracts/reminders'
import { readings } from '@/contracts/readings'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { energy } from '@/contracts/energy'
import { profile, type User } from '@/contracts/profile'
import { it as base } from '../../plugins/it'

/**
 * `today`: the day it is, on the clock too; `fromDri`: the settings of who chose the DRI equations; `phoneOf(facts, kg,
 * settings)`: the phone after it took in a file of an older version, of a woman of 40, 165 cm and 60 kg who sits;
 * `writtenAgain()`: after a file of its own, written now; `user()`: who the app then knows; `burn()`: its first guess.
 * The start of the app converts what lies on the phone itself: tests/entrypoints/worker/PhoneDatabase.test.ts
 */
const it = base
  .extend('today', () => {
    vi.setSystemTime('2026-12-28')
    return '2026-12-28'
  })
  .extend('fromDri', { energyModel: { startFrom: 'dri2023', resting: 'mifflin' } })
  .extend(
    'phoneOf',
    ({ app, today, fromDri }) =>
      async (facts: object, kg: number | null = 60, settings: object = fromDri): Promise<void> => {
        // at rest 600 + 1031.25 - 200 - 161 = 1270 kcal, and by the DRI 584.90 - 7.01 x 40 + 5.72 x 165 + 11.71 x 60 = 1951
        const woman = { sex: 'female', birthYear: 1986, heightCm: 165, everyday: 'sitting', trainingDays: 0 }
        const bodyReadings = kg ? [{ date: today, kind: 'weight', value: kg }] : []
        const file = { format: 'portion-export', version: 2, profile: { ...woman, ...facts, settings }, bodyReadings }
        await app.ask(dataFiles.import, { body: file })
      },
  )
  .extend('writtenAgain', ({ app }) => async (): Promise<void> => {
    const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    await app.ask(dataFiles.import, { body: file })
  })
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
    await phoneOf({ measuredRestingKcal: 1200 })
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
    await phoneOf({ birthYear: 2010 })
    expect((await user()).activityFactor).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that burn does not come back once the factor was taken away', async ({ app, phoneOf, writtenAgain, user }) => {
    await phoneOf({})
    await app.ask(profile.change, { body: { activityFactor: null } })
    await writtenAgain()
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
    await phoneOf({ trainingDays: 5 }, 60, settings)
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
  it('a week that was changed since is not made again', async ({ app, phoneOf, writtenAgain, user }) => {
    await phoneOf({}, 60, { dayTargets: { enabled: true, source: 'weekdays', weekdays: [2], extraKcal: 300 } })
    await app.ask(profile.change, { body: { settings: { weekdayKcal: null } } })
    await writtenAgain()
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
