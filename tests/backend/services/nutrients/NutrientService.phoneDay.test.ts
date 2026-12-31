import { describe, expect } from 'vitest'
import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { addDays } from '@/shared/utils/days'
import { ate, person } from '../../../plugins/builders/pastWeeks'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('finished', ({ app }) => async (day: string, date: string) => {
    const { days } = await app.ask(nutrients.history, { params: { code: 'iron' }, query: { from: day, to: day, date } })
    return days[0]?.finished
  })
  .extend('finishedDays', ({ app }) => async (day: string, date: string) => {
    const report = await app.ask(nutrients.report, { query: { from: day, to: day, date } })
    return report.finishedDays
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('history and report, around midnight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ahead of UTC, the day that just ended is finished', async ({ finished, finishedDays }) => {
    const tomorrow = addDays(TODAY, 1)
    await ate(await person(), TODAY, [2000])
    expect(await finished(TODAY, tomorrow)).toBe(true)
    expect(await finished(TODAY, TODAY)).toBe(false)
    expect(await finishedDays(TODAY, tomorrow)).toBe(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('behind UTC, the evening still belongs to a day that goes on', async ({ finished, finishedDays }) => {
    const yesterday = addDays(TODAY, -1)
    await ate(await person(), yesterday, [2000])
    expect(await finished(yesterday, yesterday)).toBe(false)
    expect(await finished(yesterday, TODAY)).toBe(true)
    expect(await finishedDays(yesterday, yesterday)).toBe(0)
  })
})
