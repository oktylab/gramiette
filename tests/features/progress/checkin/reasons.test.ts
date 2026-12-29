import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import type { ReadyEnergy } from '@/contracts/energy'
import { reasons } from '@/features/progress/checkin/reasons'
import { translator } from '@/i18n'
import { checkInOf, energyOf } from '../../../plugins/builders/energy'
import { formatOf } from '../../../plugins/builders/formats'

/** `said(advice, more)`: the reasons while the model learns, when the verdict itself has nothing to say */
const it = base.extend(
  'said',
  () =>
    (advice: Partial<ReadyEnergy['advice']>, more: Partial<ReadyEnergy> = {}): string[] => {
      const energy = energyOf({ ...more, advice: { ...energyOf().advice, verdict: 'learning', ...advice } })
      return reasons(energy, [], { t: translator('en'), fmt: formatOf(), user: { settings: APP_SETTINGS.defaults } })
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('reasons, what stands behind a verdict', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the way to the goal when only a step is taken, until it is answered', ({ said }) => {
    const step = {
      because: 'step',
      energy: 1900,
      plan: { ...energyOf().advice.plan, kcal: 1698, target: 1700 },
    } as const
    expect(said(step)).toEqual(['1,900 kcal for now, on the way to 1,700 kcal.'])
    expect(said(step, { last: checkInOf() })).toEqual([])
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
