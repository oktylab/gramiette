import { describe, expect, it } from 'vitest'
import { countedDays, withDoses } from '@/rules/days/countedDays'
import { finishedDays } from '@/rules/nutrients/finishedDays'

const TODAY = '2026-10-10'
const eaten = (date: string, kcal: number, unknown = 0): { date: string; kcal: number; unknown: number } => ({
  date,
  kcal,
  unknown,
})

describe('the days that count', () => {
  it('takes a day that is over when every entry has its energy', () => {
    const { counted, unsaid } = countedDays(
      [eaten('2026-10-07', 2000), eaten('2026-10-08', 900, 1), eaten('2026-10-09', 0), eaten(TODAY, 1500)],
      [],
      TODAY,
    )
    expect([...counted]).toEqual([['2026-10-07', 2000]])
    expect([...unsaid]).toEqual(['2026-10-07'])
  })

  it('believes the person, about today too', () => {
    const { counted, unsaid } = countedDays(
      [eaten('2026-10-07', 2000), eaten('2026-10-08', 900, 1), eaten(TODAY, 1500)],
      [
        { date: '2026-10-07', status: 'partial', tags: [], note: null },
        { date: '2026-10-08', status: 'complete', tags: [], note: null },
        { date: '2026-10-09', status: 'fast', tags: [], note: null },
        { date: TODAY, status: 'complete', tags: [], note: null },
      ],
      TODAY,
    )
    expect(Object.fromEntries(counted)).toEqual({ '2026-10-08': 900, '2026-10-09': 0, [TODAY]: 1500 })
    expect(unsaid.size).toBe(0)
  })
})

describe('the kcal of supplements', () => {
  it('belong to the day they were taken on, also when it was closed without food', () => {
    const days = withDoses(
      [eaten('2026-10-07', 2000)],
      [
        { date: '2026-10-07', kcal: 240 },
        { date: '2026-10-08', kcal: 120 },
        { date: '2026-10-09', kcal: 120 },
      ],
    )
    const said = [{ date: '2026-10-08', status: 'complete' as const, tags: [], note: null }]
    // nobody spoke about the 9th, and a shake alone is no logged day
    expect(Object.fromEntries(countedDays(days, said, TODAY).counted)).toEqual({
      '2026-10-07': 2240,
      '2026-10-08': 120,
    })
  })
})

describe('the finished days of the nutrients', () => {
  const facts = {
    eaten: [eaten('2026-10-07', 2000), eaten('2026-10-08', 999), eaten('2026-10-09', 1000)],
    said: [],
  }

  it('leave out a day far under the target, until the person says it was complete', () => {
    // half of 2000 is the line
    const range = { from: '2026-10-08', today: TODAY }
    expect([...finishedDays(facts, range, 0.5, () => 2000)]).toEqual(['2026-10-09'])
    const said = [{ date: '2026-10-08', status: 'complete' as const, tags: [], note: null }]
    expect(finishedDays({ ...facts, said }, range, 0.5, () => 2000)).toEqual(new Set(['2026-10-08', '2026-10-09']))
  })
})
