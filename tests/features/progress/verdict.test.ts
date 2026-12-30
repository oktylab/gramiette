import { describe, expect, it as base } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import { verdictReason, verdictTitle } from '@/features/progress/verdict'
import { translator } from '@/i18n'
import { APP_SETTINGS } from '@/config/settings/app'
import { checkInOf, energyOf } from '../../plugins/builders/energy'
import { formatOf } from '../../plugins/builders/formats'

/**
 * `title(verdict, more)`: what the check-in says of somebody with this verdict;
 * `lowered(now, wanted)`: why the target of somebody who loses this much a week, and wants to lose this much, goes down
 */
const it = base
  .extend(
    'title',
    () =>
      (verdict: ReadyEnergy['advice']['verdict'], more: Partial<ReadyEnergy> = {}): string =>
        verdictTitle(energyOf({ ...more, advice: { ...energyOf().advice, verdict } }), translator('en')),
  )
  .extend('lowered', () => (now: number, wanted: number): string | null => {
    const { advice, rate } = energyOf()
    const energy = energyOf({
      advice: { ...advice, verdict: 'eatLess' },
      rate: { ...rate, trendKgPerWeek: now, wanted },
    })
    return verdictReason(energy, translator('en'), formatOf(), { settings: APP_SETTINGS.defaults })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('verdictTitle, the answer of the check-in in a few words', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for nothing on the day it was answered', ({ title }) => {
    const answered = { last: checkInOf() }
    expect([title('eatLess'), title('settling')]).toEqual(['Lower your target', 'Too early to tell'])
    expect([title('eatLess', answered), title('settling', answered)]).toEqual(['Check-in done', 'Check-in done'])
    expect(title('onTrack', answered)).toBe('On course')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('verdictReason, why the target changes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never names the same pace twice', ({ lowered }) => {
    expect(lowered(-0.4, -0.8)).toBe('You lose 0.4 kg a week. The plan is to lose 0.8 kg.')
    expect(lowered(-0.96, -1.04)).toBe('You lose 0.96 kg a week. The plan is to lose 1.04 kg.')
  })
})
