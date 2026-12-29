import { describe, expect } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { addDays } from '@/domain/days'
import { ate, person } from '../../plugins/builders/pastWeeks'
import { TODAY } from '../../plugins/clock'
import { it as base } from '../../plugins/it'

/**
 * On a phone whose day is `date`, while TODAY is the day of UTC, the only one the engine knows by itself:
 * `finished(day, date)`: whether that day is over; `finishedDays(day, date)`: how many a report of that day alone counts
 */
const it = base
  .extend('finished', ({ app }) => async (day: string, date: string) => {
    const { days } = await app.ask(nutrients.history, { query: { code: 'iron', from: day, to: day, date } })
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
    // Paris at 00:30: the phone is a day further than UTC
    const tomorrow = addDays(TODAY, 1)
    await ate(await person(), TODAY, [2000])
    expect(await finished(TODAY, tomorrow)).toBe(true)
    expect(await finished(TODAY, TODAY)).toBe(false)
    expect(await finishedDays(TODAY, tomorrow)).toBe(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('behind UTC, the evening still belongs to a day that goes on', async ({ finished, finishedDays }) => {
    // Montreal at 20:00: UTC is already a day further than the phone
    const yesterday = addDays(TODAY, -1)
    await ate(await person(), yesterday, [2000])
    expect(await finished(yesterday, yesterday)).toBe(false)
    expect(await finished(yesterday, TODAY)).toBe(true)
    expect(await finishedDays(yesterday, yesterday)).toBe(0)
  })
})
