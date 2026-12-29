import { describe, expect, it as base } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import { verdictTitle } from '@/features/progress/verdict'
import { translator } from '@/i18n'
import { checkInOf, energyOf } from '../../plugins/builders/energy'

/** `title(verdict, more)`: what the check-in says of somebody with this verdict */
const it = base.extend(
  'title',
  () =>
    (verdict: ReadyEnergy['advice']['verdict'], more: Partial<ReadyEnergy> = {}): string =>
      verdictTitle(energyOf({ ...more, advice: { ...energyOf().advice, verdict } }), translator('en')),
)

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
