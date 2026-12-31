import { describe, expect, it as base } from 'vitest'
import { translator } from '@/shared/i18n/language/translator'
import { ProfileInput, type User } from '@/shared/schemas/profile/profile'
import type { YouNow, YouSetting } from '@/frontend/features/you/schemas/youSettings'
import { searchedSettings } from '@/frontend/features/you/utils/settings/youSearchSettings'
import { activitySettings, bodySettings } from '@/frontend/features/you/utils/settings/youBodySettings'
import {
  allergenSettings,
  foodSettings,
  generalSettings,
  lookSettings,
} from '@/frontend/features/you/utils/settings/youSettings'
import { formatOf } from '../../../../../plugins/builders/formats'
import { HEAVY_MAN } from '../../../../../plugins/builders/bodies'
import { userOf } from '../../../../../plugins/builders/users'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('nowOf', () => (over: Partial<User> = {}): YouNow => ({
    t: translator('en'),
    fmt: formatOf(),
    user: userOf(over),
  }))
  .extend('optionsOf', () => (settings: YouSetting[], id: string) => {
    const setting = settings.find((one) => one.id === id)
    return setting?.kind === 'choice' ? setting.options : []
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the settings of a page', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have the row that the search opens', ({ nowOf }) => {
    const now = nowOf()
    const pages = {
      general: generalSettings(now),
      look: lookSettings(now),
      food: foodSettings(now),
      body: [...bodySettings(now), ...activitySettings(now, null)],
    }
    const found = searchedSettings().map(({ href }) => href)
    const rows = Object.entries(pages).flatMap(([page, settings]) =>
      settings.map(({ id }) => `/settings/${page}#${id}`),
    )
    expect(rows.filter((row) => !found.includes(row))).toEqual([])
    expect(rows.filter((row, at) => rows.indexOf(row) !== at)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('save only what the profile takes', ({ nowOf }) => {
    const now = nowOf()
    const settings = [generalSettings, lookSettings, foodSettings, bodySettings, allergenSettings].flatMap((page) =>
      page(now),
    )
    const choices = [...settings, ...activitySettings(now, null)].flatMap((one) =>
      one.kind === 'choice' ? one.options.map(({ saves }) => saves) : [],
    )
    expect(choices.length).toBe(40)
    expect(choices.filter((saves) => !ProfileInput.safeParse(saves).success)).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('generalSettings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the hours and the days as the person reads them', ({ nowOf, optionsOf }) => {
    const settings = generalSettings(nowOf())
    expect(optionsOf(settings, 'weekStart').map(({ label }) => label)).toEqual(['Monday', 'Saturday', 'Sunday'])
    expect(optionsOf(settings, 'energyUnit').map(({ label }) => label)).toEqual(['kcal', 'kJ'])
    expect(optionsOf(settings, 'dayStart')).toHaveLength(7)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('allergenSettings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds one to the others and takes one away', ({ nowOf }) => {
    const now = nowOf()
    now.user.settings = { ...now.user.settings, allergens: ['milk'] }
    const savesOf = (title: string, isOn: boolean): unknown => {
      const setting = allergenSettings(now).find((one) => one.title === title)
      return setting?.kind === 'switch' ? setting.saves(isOn) : null
    }
    expect(savesOf('Gluten', true)).toEqual({ settings: { allergens: ['milk', 'gluten'] } })
    expect(savesOf('Milk', false)).toEqual({ settings: { allergens: [] } })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('bodySettings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets what somebody else was calculated as', ({ nowOf, optionsOf }) => {
    const sex = bodySettings(nowOf({ sex: 'male', calcAs: 'female' })).find(({ id }) => id === 'sex')
    expect(sex).toMatchObject({ value: 'male' })
    const options = optionsOf(bodySettings(nowOf()), 'sex')
    expect(options.at(-1)).toMatchObject({ value: 'otherFemale', saves: { sex: 'other', calcAs: 'female' } })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('activitySettings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what training adds, and asks a man for no pregnancy', ({ nowOf, optionsOf }) => {
    const settings = activitySettings(nowOf({ sex: 'male' }), HEAVY_MAN)
    const days = optionsOf(settings, 'trainingDays')
    expect(days.map(({ subtitle }) => subtitle).slice(0, 4)).toEqual([
      undefined,
      '+ 40 kcal a day',
      '+ 80 kcal a day',
      '+ 120 kcal a day',
    ])
    expect(settings.map(({ id }) => id)).toEqual(['trainingDays', 'restingKcal'])
    expect(activitySettings(nowOf(), null).map(({ id }) => id)).toEqual(['trainingDays', 'restingKcal', 'life'])
  })
})
