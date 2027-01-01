import { dataFiles, ExportFile } from '@/shared/schemas/profile/dataFiles'
import { describe, expect } from 'vitest'
import { profile } from '@/shared/schemas/profile/profile'
import { it as base } from '../../plugins/it'
import { OTHER_SETTINGS } from '../../plugins/builders/settings'
import { phoneWith } from '../../plugins/rawRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('change', ({ app }) => async (settings: object): Promise<void> => {
    await app.ask(profile.change, { body: { settings } })
  })
  .extend('settings', ({ app }) => async (): Promise<Record<string, unknown>> => {
    return (await app.ask(profile.get, {})).item.settings
  })
  .extend('inTheFile', ({ app }) => async (): Promise<unknown> => {
    const { text } = await app.file(dataFiles.export, {})
    return ExportFile.parse(JSON.parse(text)).profile.settings
  })
  .extend('store', ({ settings }) => async (stored: object): Promise<Record<string, unknown>> => {
    await phoneWith((add) => add('profiles', { settings: stored }))
    return settings()
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a setting', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept when it is changed, each of them, and leaves no trace when it is put back', async ({
    change,
    settings,
    store,
    inTheFile,
  }) => {
    const before = await store({})
    for (const [key, other] of Object.entries(OTHER_SETTINGS)) {
      expect.soft(before[key], `${key} is another one`).not.toEqual(other)
      await change({ [key]: other })
      expect.soft(await settings(), key).toEqual({ ...before, [key]: other })
      expect.soft(await inTheFile(), `${key} is written down`).toEqual({ [key]: other })
      await change({ [key]: before[key] })
      expect.soft(await settings(), `${key} is as it was`).toEqual(before)
    }
    expect(await inTheFile()).toEqual({})
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when it cannot be', async ({ app, settings }) => {
    const before = await settings()
    const lunch = { enabled: true, time: '12:00' }
    const twice = ['A', 'B'].map((name) => ({ id: 'a', name }))
    const wrong = {
      'one nobody knows': { rings: [] },
      'a source of food there is not': { foodSources: { gold: true } },
      'an allergen there is not': { allergens: ['kryptonite'] },
      'two meals of one id': { mealSlots: twice },
      'a reminder at 25:00': { mealReminders: { lunch: { ...lunch, time: '25:00' } } },
      'a reminder without a time': { mealReminders: { lunch: { enabled: true } } },
      'a reminder of no meal': { mealReminders: { 'My Lunch': lunch } },
      'a country there is not': { offCountry: 'QQ' },
      'a country by its name': { offCountry: 'switzerland' },
    }
    const shapeless = Object.keys(OTHER_SETTINGS).map((key) => [key, { [key]: { not: ['this'] } }] as const)
    for (const [what, sent] of [...Object.entries(wrong), ...shapeless])
      expect.soft(await app.refusal(profile.change, { body: { settings: sent } }), what).toBe('invalid_input')
    expect(await settings()).toEqual(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('falls back alone when it is broken on the phone, and only in the part that is broken', async ({ store }) => {
    const before = await store({})
    const broken = Object.fromEntries(Object.keys(OTHER_SETTINGS).map((key) => [key, { not: ['this'] }]))
    expect(await store({ ...broken, rings: [], dayStartHour: 3 })).toEqual({ ...before, dayStartHour: 3 })
    const inPart = await store({
      allergens: ['milk', 'moonstone'],
      foodSources: { usda: false, atlantis: true, off: 'yes' },
      energyModel: { fatPerKg: 1, floorMale: 1600 },
    })
    expect(inPart, 'an allergen is not forgotten').toEqual({
      ...before,
      allergens: ['milk'],
      foodSources: { usda: false },
      energyModel: { fatPerKg: 1 },
    })
  })
})
