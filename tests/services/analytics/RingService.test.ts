import { describe, expect } from 'vitest'
import { type RingDay, rings } from '@/contracts/rings'
import { targets } from '@/contracts/targets'
import { ateOn } from '../../plugins/builders/nutrientDays'
import { it as base } from '../../plugins/it'

/** `between(from, to)`: the rings of those days */
const it = base.extend('between', ({ app }) => async (from: string, to: string): Promise<RingDay[]> => {
  return (await app.ask(rings.list, { query: { from, to } })).days
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, with targets from the 3rd and others from the 5th', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.beforeEach(async ({ app }) => {
    const first = { energy: 1900, protein: 110, sugars: 50 }
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-03', targets: first } })
    const second = { energy: 2100, protein: 125 }
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-05', targets: second } })
    await ateOn(app, '2026-03-04', { energy: 640, protein: 31, carbohydrate: 70, fat: 22 })
    await ateOn(app, '2026-03-04', { energy: 1010, protein: 54, carbohydrate: 95, fat: 41 })
    await ateOn(app, '2026-03-05', { energy: 1220, protein: 66 })
    await ateOn(app, '2026-03-05', { protein: 18 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fills them with what was eaten, against the targets of that day', async ({ between }) => {
    expect(await between('2026-03-04', '2026-03-05')).toEqual([
      {
        date: '2026-03-04',
        logged: true,
        values: { energy: 1650, protein: 85, carbohydrate: 165, fat: 63 },
        partial: [],
        targets: { energy: 1900, protein: 110 },
      },
      // one of the two does not say its energy, so there was at least this much
      {
        date: '2026-03-05',
        logged: true,
        values: { energy: 1220, protein: 84 },
        partial: ['energy'],
        targets: { energy: 2100, protein: 125 },
      },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the days nobody ate on, also from before a target was set', async ({ between }) => {
    // nothing was set yet on the 2nd: it is measured by what was set first; sugars have no ring
    const empty = { logged: false, values: {}, targets: { energy: 1900, protein: 110 }, partial: [] }
    expect(await between('2026-03-02', '2026-03-03')).toEqual([
      { date: '2026-03-02', ...empty },
      { date: '2026-03-03', ...empty },
    ])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // two years with a leap day are 731 days
  it.for([
    ['backwards', '2026-03-05', '2026-03-02'],
    ['over two years', '2024-01-01', '2026-01-02'],
    ['from no day', 'soon', '2026-03-02'],
  ] as const)('refuses a range %s', async ([, from, to], { app }) => {
    expect(await app.refusal(rings.list, { query: { from, to } })).toBe('invalid_range')
  })
})
