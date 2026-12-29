import { describe, expect } from 'vitest'
import { rings } from '@/contracts/rings'
import { targets } from '@/contracts/targets'
import { ateOn } from '../../plugins/builders/nutrientDays'
import { it } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fills them with what was eaten, against the targets of that day', async ({ app }) => {
    const [first, second] = [
      { energy: 1900, protein: 110 },
      { energy: 2100, protein: 125 },
    ]
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-03', targets: { ...first, sugars: 50 } } })
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-05', targets: second } })
    await ateOn(app, '2026-03-04', { energy: 640, protein: 31, carbohydrate: 70, fat: 22 })
    await ateOn(app, '2026-03-04', { energy: 1010, protein: 54, carbohydrate: 95, fat: 41 })
    await ateOn(app, '2026-03-05', { energy: 1220, protein: 66 })
    await ateOn(app, '2026-03-05', { protein: 18 })

    // nothing was set yet on the 2nd: it is measured by what was set first; sugars have no ring
    const { days } = await app.ask(rings.list, { query: { from: '2026-03-02', to: '2026-03-05' } })
    const empty = { logged: false, values: {}, targets: first, partial: [] }
    expect(days).toEqual([
      { date: '2026-03-02', ...empty },
      { date: '2026-03-03', ...empty },
      {
        date: '2026-03-04',
        logged: true,
        values: { energy: 1650, protein: 85, carbohydrate: 165, fat: 63 },
        partial: [],
        targets: first,
      },
      // one of the two does not say its energy, so there was at least this much
      {
        date: '2026-03-05',
        logged: true,
        values: { energy: 1220, protein: 84 },
        partial: ['energy'],
        targets: second,
      },
    ])
  })
})
