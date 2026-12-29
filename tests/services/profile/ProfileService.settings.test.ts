import { describe, expect } from 'vitest'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { profile } from '@/contracts/profile'
import { person } from '../../plugins/builders/pastWeeks'
import { OTHER_SETTINGS } from '../../plugins/builders/settings'
import { it as base } from '../../plugins/it'

/**
 * `change(settings)`; `refusal(settings)`: the code of it; `settings()`: what the app says of them; `changed()`: those a
 * file with the data names, which are the ones that are not at their default; `store(settings)`: writes them into the
 * database as they are, also what nobody may send, and says what the app makes of them
 */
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
        (await app.ask(profile.get, {})).user.settings,
  )
  .extend('changed', ({ app }) => async (): Promise<unknown> => {
    const { text } = await app.file(dataFiles.export, {})
    return ExportFile.parse(JSON.parse(text)).profile.settings
  })
  .extend('store', ({ settings }) => async (stored: object): Promise<Record<string, unknown>> => {
    await person({ settings: stored })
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
  it('cards of Today that are not named stand where they stand for somebody new', async ({ change, settings }) => {
    await change({ today: { order: ['meals'], hidden: ['week'] } })
    const { today } = await settings()
    const order = ['week', 'overview', 'activities', 'meals', 'fits', 'drinks', 'note']
    expect(today).toEqual({ order, hidden: ['week'] })
  })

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
      // floorMale was a setting once
      energyModel: { fatPerKg: 1, floorMale: 1600 },
    })
    expect(allergens).toEqual(['milk'])
    expect(foodSources).toEqual({ usda: false })
    expect(energyModel).toEqual({ fatPerKg: 1 })
  })
})
