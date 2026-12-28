import { describe, expect, it } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { addDays } from '@/domain/days'
import { ate, person, TODAY } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

// TODAY is the day of UTC, the only one the engine knows by itself.
describe('the nutrients around midnight', () => {
  const app = openApp()
  const yesterday = addDays(TODAY, -1)
  const tomorrow = addDays(TODAY, 1)
  const finished = async (day: string, date: string): Promise<boolean | undefined> => {
    const { days } = await app.ask(nutrients.history, { query: { code: 'iron', from: day, to: day, date } })
    return days[0]?.finished
  }
  const finishedDays = async (day: string, date: string): Promise<number> =>
    (await app.ask(nutrients.report, { query: { from: day, to: day, date } })).finishedDays

  it('ahead of UTC, the day that just ended is finished', async () => {
    // Paris at 00:30: the phone is a day further than UTC
    await ate(await person(), TODAY, [2000])
    expect(await finished(TODAY, tomorrow)).toBe(true)
    expect(await finished(TODAY, TODAY)).toBe(false)
    expect(await finishedDays(TODAY, tomorrow)).toBe(1)
  })

  it('behind UTC, the evening still belongs to a day that goes on', async () => {
    // Montreal at 20:00: UTC is already a day further than the phone
    await ate(await person(), yesterday, [2000])
    expect(await finished(yesterday, yesterday)).toBe(false)
    expect(await finished(yesterday, TODAY)).toBe(true)
    expect(await finishedDays(yesterday, yesterday)).toBe(0)
  })
})
