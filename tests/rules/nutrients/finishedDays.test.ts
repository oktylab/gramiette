import { describe, expect, it } from 'vitest'
import { finishedDays } from '@/rules/nutrients/finishedDays'
import { eatenOn, saidOn } from '../../plugins/builders/energyDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('finishedDays, the finished days of the nutrients', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave out a day far under the target, until the person says it was complete', () => {
    const eaten = [eatenOn('2026-10-07', 2000), eatenOn('2026-10-08', 999), eatenOn('2026-10-09', 1000)]
    // half of 2000 is the line
    const range = { from: '2026-10-08', today: '2026-10-10' }
    expect([...finishedDays({ eaten, said: [] }, range, 0.5, () => 2000)]).toEqual(['2026-10-09'])
    const said = [saidOn('2026-10-08', { status: 'complete' })]
    expect(finishedDays({ eaten, said }, range, 0.5, () => 2000)).toEqual(new Set(['2026-10-08', '2026-10-09']))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have today among them only when the person says it was complete', () => {
    const eaten = [eatenOn('2026-10-09', 2000), eatenOn('2026-10-10', 2000)]
    const range = { from: '2026-10-09', today: '2026-10-10' }
    expect([...finishedDays({ eaten, said: [] }, range, 0.5, () => 2000)]).toEqual(['2026-10-09'])
    const said = [saidOn('2026-10-10', { status: 'complete' })]
    expect(finishedDays({ eaten, said }, range, 0.5, () => 2000)).toEqual(new Set(['2026-10-09', '2026-10-10']))
  })
})
