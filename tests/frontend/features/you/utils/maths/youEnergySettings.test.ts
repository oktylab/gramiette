import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS } from '@/shared/config/settings/app'
import { ENERGY, type EnergySettings } from '@/shared/config/settings/energy'
import { translator } from '@/shared/i18n/language/translator'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import { energyChange, energySetting } from '@/frontend/features/you/utils/maths/youEnergySettings'
import { energyOf } from '../../../../../plugins/builders/energy'
import { formatOf } from '../../../../../plugins/builders/formats'
import { userOf } from '../../../../../plugins/builders/users'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'userWith',
    () =>
      (energyModel: Partial<EnergySettings>, over: Partial<User> = {}): User =>
        userOf({ settings: { ...APP_SETTINGS.defaults, energyModel }, ...over }),
  )
  .extend(
    'settingOf',
    () =>
      (id: keyof EnergySettings, user = userOf(), energy: ReadyEnergy | null = energyOf()) =>
        energySetting(id, { t: translator('en'), fmt: formatOf(), user, energy, goal: 'lose' }),
  )
  .extend('aboutOf', ({ settingOf }) => (...given: Parameters<typeof settingOf>): string | null => {
    const setting = settingOf(...given)
    return 'about' in setting ? (setting.about ?? null) : null
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('energySetting, what a setting of the calculation does', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what is worked out now', ({ aboutOf }) => {
    expect(aboutOf('resting')).toBe('1,400 kcal a day, by Mifflin St Jeor')
    const { burn } = energyOf()
    const measured = energyOf({
      burn: { ...burn, resting: { kcal: 1510, formula: 'measured', terms: [], plus: 0 } },
    })
    expect(aboutOf('resting', userOf(), measured)).toBe('1,510 kcal a day, the value you typed in')
    expect(aboutOf('proteinBasis')).toBe('55 kg of your 70 kg count')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says that training makes the protein higher, and from when on', ({ aboutOf, userWith }) => {
    expect(aboutOf('proteinPerKg')).toBe('Higher, because you train 3 times a week')
    expect(aboutOf('proteinPerKg', userOf({ trainingDays: 1 }))).toBe('Goes up from 2 trainings a week on')
    expect(aboutOf('proteinPerKg', userWith({ proteinPerKg: 2.2 }))).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a line for each of them, also before anything is known', ({ aboutOf }) => {
    const silent = ENERGY.keys.filter((id) => !aboutOf(id, userOf(), null))
    expect(silent.toSorted()).toEqual(['proteinBasis', 'resting'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what differs from the usual, and nothing when the same is chosen again', ({ settingOf, userWith }) => {
    const setting = settingOf('resting', userWith({ checkInEvery: 14 }))
    const options = setting.kind === 'choice' ? setting.options : []
    expect(options.find(({ value }) => value === 'katch')?.saves).toEqual({
      settings: { energyModel: { checkInEvery: 14, resting: 'katch' } },
    })
    expect(options.find(({ value }) => value === setting.kind)?.saves).toBeUndefined()
    expect(options.find(({ value }) => value === 'auto')?.saves).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back to the usual settings', ({ userWith }) => {
    expect(energyChange(userWith({ resting: 'katch' }), ENERGY.defaults)).toEqual({ settings: { energyModel: {} } })
  })
})
