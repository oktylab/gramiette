import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import type { ReadyEnergy } from '@/contracts/energy'
import { reasons } from '@/features/progress/checkin/reasons'
import { translator } from '@/i18n'
import { energyOf } from '../../../plugins/builders/energy'
import { energyDay } from '../../../plugins/builders/energyDays'
import { formatOf } from '../../../plugins/builders/formats'
import { historyDay } from '../../../plugins/builders/historyDays'

/**
 * `said(advice, more)`: the reasons while the model learns, when the verdict itself has nothing to say;
 * `why(intake)`: those of somebody on course who ate this on five days with a target of 1900;
 * `aims(kcal, verdict, kgPerWeek)`: those of somebody with this target, who wants to go this way
 */
const it = base
  .extend('said', () => (advice: Partial<ReadyEnergy['advice']>, more: Partial<ReadyEnergy> = {}): string[] => {
    const energy = energyOf({ ...more, advice: { ...energyOf().advice, verdict: 'learning', ...advice } })
    return reasons(energy, [], { t: translator('en'), fmt: formatOf(), user: { settings: APP_SETTINGS.defaults } })
  })
  .extend('why', () => (intake: number): string[] => {
    const dates = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']
    const energy = energyOf({ points: dates.map((date) => energyDay({ date, intake })) })
    const days = dates.map((date) => historyDay({ date, targets: { energy: 1900 } }))
    return reasons(energy, days, { t: translator('en'), fmt: formatOf(), user: { settings: APP_SETTINGS.defaults } })
  })
  .extend('aims', () => (kcal: number, verdict: 'eatLess' | 'eatMore', kgPerWeek: number): string[] => {
    const { advice, pace } = energyOf()
    const more = { current: { energy: kcal }, advice: { ...advice, verdict }, pace: { ...pace, kgPerWeek } }
    const words = { t: translator('en'), fmt: formatOf(), user: { settings: APP_SETTINGS.defaults } }
    return reasons(energyOf(more), [], words)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('reasons, what stands behind a verdict', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the food first where it left the target, else the scale', ({ why }) => {
    // 2300 eaten on a target of 1900
    expect(why(2300)).toEqual(['You ate about 400 kcal over the target.'])
    expect(why(1950)).toEqual(['You lose 0.5 kg a week, as planned.'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names a target that no way to the goal leads over', ({ aims }) => {
    // she burns 2150
    expect(aims(2300, 'eatLess', -0.4)).toEqual(['Your target is above what you burn.'])
    expect(aims(1900, 'eatMore', 0.2)).toEqual(['Your target is below what you burn.'])
    expect(aims(1900, 'eatLess', -0.4)).toEqual(['You lose 0.5 kg a week. The plan is to lose 0.5 kg.'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names a limit only when it decided the number', ({ said }) => {
    const plan = { ...energyOf().advice.plan, limit: 'least' } as const
    expect(said({ plan, notes: ['least'], because: 'limit' })).toEqual([
      'Held at the least food a diet can have without a doctor.',
    ])
    expect(said({ plan, notes: ['least'], because: 'plan' })).toEqual([])
    const older = { ...plan, limit: 'floor' } as const
    expect(said({ plan: older, notes: ['floor'], because: 'limit' })).toEqual(['Limited by your lowest calories.'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps other notes, and leaves a long diet to the pause it asks for', ({ said }) => {
    expect(said({ notes: ['longDiet', 'fewDays'] })).toEqual(['More logged days make this surer.'])
  })
})
