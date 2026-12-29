import type { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reminders } from '@/contracts/reminders'
import { readings } from '@/contracts/readings'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { energy } from '@/contracts/energy'
import { profile, type User } from '@/contracts/profile'
import { OlderSettingsService } from '@/services/profile/OlderSettingsService'
import { app } from '../../support/openApp'
import { phoneWith } from '../../support/rawRows'
import { scopeOn } from '../../support/scopeOn'

const PERSON = '00000000-0000-4000-8000-000000000001'
const TODAY = '2026-12-28'
const FROM_DRI = { energyModel: { startFrom: 'dri2023', resting: 'mifflin' } }

// A woman of 40, 165 cm and 60 kg who sits. At rest 600 + 1031.25 - 200 - 161 = 1270 kcal, and by the DRI
// 584.90 - 7.01 x 40 + 5.72 x 165 + 11.71 x 60 = 1951.
const FACTS = { sex: 'female', birth_year: 1986, height_cm: 165, everyday: 'sitting', training_days: 0 }

describe('settings of an older version', () => {
  let pg: PGlite

  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T12:00:00`) }))
  afterEach(async () => {
    vi.useRealTimers()
    await pg.close()
  })

  async function phoneOf(facts: object, kg: number | null = 60, settings: object = FROM_DRI): Promise<void> {
    pg = await phoneWith(async (add) => {
      await add('profiles', { id: PERSON, ...FACTS, ...facts, settings })
      if (kg) await add('body_readings', { user_id: PERSON, date: TODAY, kind: 'weight', value: kg })
    })
    await convert()
  }
  const convert = (): Promise<void> => scopeOn(drizzle(pg)).use(OlderSettingsService).convert()
  const person = async (): Promise<User> => (await app.ask(profile.get, {})).user
  async function burn(): Promise<number | null> {
    const state = await app.ask(energy.get, { query: { date: TODAY } })
    return state.ready ? state.burn.guess : null
  }

  it('a burn from the DRI equations stays the same as a factor of the person, and the choice is gone', async () => {
    await phoneOf({})
    const { activityFactor, settings } = await person()
    expect(activityFactor).toBeCloseTo(1950.9 / 1270, 4)
    expect(settings.energyModel).toEqual({ resting: 'mifflin' })
    expect(await burn()).toBe(1951)
  })

  it('that burn stays the same over a resting energy from a lab', async () => {
    await phoneOf({ measured_resting_kcal: 1200 })
    expect((await person()).activityFactor).toBeCloseTo(1950.9 / 1200, 4)
    expect(await burn()).toBe(1951)
  })

  it('that burn was never there without a weight, or for somebody too young for the equations', async () => {
    await phoneOf({}, null)
    expect(await person()).toMatchObject({ activityFactor: null, settings: { energyModel: { resting: 'mifflin' } } })
    await app.ask(readings.save, { body: { date: TODAY, kind: 'weight', value: 60 } })
    expect(await burn()).toBe(1905) // 1270 x 1.5, the level of who sits
    await pg.close()
    await phoneOf({ birth_year: 2010 })
    expect((await person()).activityFactor).toBeNull()
  })

  it('that burn is looked for at every start, and does not come back once the factor was taken away', async () => {
    await phoneOf({})
    await app.ask(profile.change, { body: { activityFactor: null } })
    await convert()
    expect((await person()).activityFactor).toBeNull()
  })

  it('that burn stays the same in a file with the data, too', async () => {
    await phoneOf({})
    const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    const { activityFactor: _unknownThen, ...known } = file.profile
    await app.ask(profile.change, { body: { activityFactor: null } })
    await app.ask(dataFiles.import, { body: { ...file, profile: { ...known, settings: FROM_DRI } } })
    expect(await burn()).toBe(1951)
    expect((await person()).settings.energyModel).toEqual({ resting: 'mifflin' })
  })
  it('training days become an amount for each weekday, on the phone and in a file', async () => {
    const settings = { dayTargets: { enabled: true, source: 'weekdays', weekdays: [2, 6], extraKcal: 300 } }
    await phoneOf({ training_days: 5 }, 60, settings)
    // 2 x 300 over 5 days
    const week = { trainingDays: 2, settings: { weekdayKcal: [-120, -120, 300, -120, -120, -120, 300] } }
    expect(await person()).toMatchObject(week)

    const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    await app.ask(profile.change, { body: { trainingDays: 0, settings: { weekdayKcal: null } } })
    await app.ask(dataFiles.import, { body: { ...file, profile: { ...file.profile, settings } } })
    expect(await person()).toMatchObject(week)
  })

  it('a week that was changed since is not made again', async () => {
    await phoneOf({}, 60, { dayTargets: { enabled: true, source: 'weekdays', weekdays: [2], extraKcal: 300 } })
    await app.ask(profile.change, { body: { settings: { weekdayKcal: null } } })
    await convert()
    expect((await person()).settings.weekdayKcal).toBeNull()
  })

  it('reminders that went are none, and what the quiet hours silenced is off', async () => {
    const settings = {
      logReminder: { enabled: true, time: '20:00' },
      proteinNudge: { enabled: true, time: '19:00' },
      weeklySummary: true,
      quietHours: { enabled: true, from: '22:00', to: '07:00' },
      mealReminders: { dinner: { enabled: true, time: '22:30' } },
    }
    await phoneOf({}, 60, settings)
    expect(await app.ask(reminders.list, {})).toEqual({ items: [] })
    expect((await person()).settings.mealReminders).toEqual({ dinner: { enabled: false, time: '22:30' } })
  })
})
