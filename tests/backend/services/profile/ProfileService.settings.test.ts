import { describe, expect } from 'vitest'
import { dataFiles, ExportFile } from '@/shared/schemas/profile/dataFiles'
import { profile } from '@/shared/schemas/profile/profile'
import { OTHER_SETTINGS } from '../../../plugins/builders/settings'
import { it as base } from '../../../plugins/it'
import { phoneWith } from '../../../plugins/rawRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('change', ({ app }) => (settings: object): Promise<unknown> => {
    return app.ask(profile.change, { body: { settings } })
  })
  .extend('refusal', ({ app }) => (settings: object): Promise<string> => {
    return app.refusal(profile.change, { body: { settings } })
  })
  .extend(
    'settings',
    ({ app }) =>
      async (): Promise<Record<string, unknown>> =>
        (await app.ask(profile.get, {})).item.settings,
  )
  .extend('changed', ({ app }) => async (): Promise<unknown> => {
    const { text } = await app.file(dataFiles.export, {})
    return ExportFile.parse(JSON.parse(text)).profile.settings
  })
  .extend('store', ({ settings }) => async (stored: object): Promise<Record<string, unknown>> => {
    await phoneWith((add) => add('profiles', { settings: stored }))
    return settings()
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, every setting', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(Object.entries(OTHER_SETTINGS))(
    '%s: changed, kept, and back at its default without a trace',
    async ([key, other], { change, settings, store, changed }) => {
      const before = await store({})
      expect(before[key]).not.toEqual(other)
      await change({ [key]: other })
      expect(await settings()).toEqual({ ...before, [key]: other })
      expect(await changed()).toEqual({ [key]: other })

      await change({ [key]: before[key] })
      expect(await settings()).toEqual(before)
      expect(await changed()).toEqual({})
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(Object.keys(OTHER_SETTINGS))(
    '%s: something impossible is refused, and falls back when it is stored',
    async (key, { refusal, store }) => {
      const defaults = await store({})
      expect(await refusal({ [key]: { not: ['this'] } })).toBe('invalid_input')
      expect(await store({ onboarded: true, [key]: { not: ['this'] } })).toEqual({
        ...defaults,
        onboarded: key !== 'onboarded',
      })
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, a setting that cannot be', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one that nobody knows is refused, and ignored when it is stored', async ({ refusal, store }) => {
    const defaults = await store({})
    expect(await refusal({ rings: [] })).toBe('invalid_input')
    expect(await refusal({ foodSources: { gold: true } })).toBe('invalid_input')
    expect(await store({ rings: [], dayStartHour: 3 })).toEqual({ ...defaults, dayStartHour: 3 })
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
  it('of a list or a table only the broken part falls back: an allergen is not forgotten', async ({ store }) => {
    const { allergens, foodSources, energyModel } = await store({
      allergens: ['milk', 'moonstone'],
      foodSources: { usda: false, atlantis: true, off: 'yes' },
      energyModel: { fatPerKg: 1, floorMale: 1600 },
    })
    expect(allergens).toEqual(['milk'])
    expect(foodSources).toEqual({ usda: false })
    expect(energyModel).toEqual({ fatPerKg: 1 })
  })
})
