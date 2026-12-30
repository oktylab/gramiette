import { describe, expect } from 'vitest'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { energy } from '@/contracts/energy'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { reminders } from '@/contracts/reminders'
import { TODAY } from '../../plugins/clock'
import { it as base } from '../../plugins/it/profile'

const it = base
  .extend('fromDri', { energyModel: { startFrom: 'dri2023', resting: 'mifflin' } })
  .extend(
    'phoneOf',
    ({ app, fromDri }) =>
      async (facts: object, kg: number | null = 60, settings: object = fromDri): Promise<void> => {
        const woman = { sex: 'female', birthYear: 1986, heightCm: 165, everyday: 'sitting', trainingDays: 0 }
        const bodyReadings = kg ? [{ date: TODAY, kind: 'weight', value: kg }] : []
        const file = { format: 'portion-export', version: 2, profile: { ...woman, ...facts, settings }, bodyReadings }
        await app.ask(dataFiles.import, { body: file })
      },
  )
  .extend('writtenAgain', ({ app }) => async (): Promise<void> => {
    const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    await app.ask(dataFiles.import, { body: file })
  })
  .extend('burn', ({ app }) => async (): Promise<number | null> => {
    const state = await app.ask(energy.get, { query: { date: TODAY } })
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
    phoneOf,
    user,
    burn,
  }) => {
    await phoneOf({}, null)
    expect(await user()).toMatchObject({ activityFactor: null, settings: { energyModel: { resting: 'mifflin' } } })
    await app.ask(readings.save, { body: { date: TODAY, kind: 'weight', value: 60 } })
    expect(await burn()).toBe(1905)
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
