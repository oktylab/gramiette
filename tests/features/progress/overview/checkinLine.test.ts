import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import type { ReadyEnergy } from '@/contracts/energy'
import { checkinLine } from '@/features/progress/overview/checkinLine'
import { translator } from '@/i18n'
import { energyOf } from '../../../plugins/builders/energy'
import { formatOf } from '../../../plugins/builders/formats'

/** `line(advice, more)`: the line of somebody with a target of 1900 */
const it = base.extend(
  'line',
  () =>
    (advice: Partial<ReadyEnergy['advice']> = {}, more: Partial<ReadyEnergy> = {}): string | null => {
      const energy = energyOf({ ...more, advice: { ...energyOf().advice, ...advice } })
      return checkinLine(energy, translator('en'), formatOf(), { settings: APP_SETTINGS.defaults })
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('checkinLine, what waits behind the check-in', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the new target while it is offered, before anything else', ({ line }) => {
    const lowDays = [{ date: '2026-12-27', kcal: 400, usual: 1900 }]
    expect(line({ verdict: 'eatLess' }, { due: true, lowDays, proposed: { energy: 1750 } })).toBe('1,900 → 1,750 kcal')
    expect(line({}, { lowDays })).toBe('Was that everything?')
  })
})
