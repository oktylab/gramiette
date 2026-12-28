import { describe, expect, it } from 'vitest'
import { weekSummary } from '@/rules/days/weekSummary'

const EMPTY = { kcal: null, protein: null, target: { protein: 100 } }

describe('weekSummary', () => {
  it('says how much of the week is logged, and the average of those days', () => {
    const days = [{ ...EMPTY, kcal: 2000 }, { ...EMPTY, kcal: 1501 }, { ...EMPTY, kcal: 0 }, EMPTY]
    expect(weekSummary(days)).toMatchObject({ logged: 2, of: 4, avgKcal: 1751 })
  })

  it('counts protein as reached from 90 % of the target on', () => {
    const days = [90, 89].map((protein) => ({ kcal: 2000, protein, target: { protein: 100 } }))
    expect(weekSummary([...days, { ...EMPTY, kcal: 2000, target: null }])).toMatchObject({
      proteinHit: 1,
      proteinDays: 2,
    })
  })

  it('knows no average of an empty week', () => {
    expect(weekSummary([EMPTY])).toEqual({ logged: 0, of: 1, avgKcal: null, proteinHit: 0, proteinDays: 0 })
  })

  it('leaves out a day whose food does not state its protein: not known is not missed', () => {
    const days = [95, null].map((protein) => ({ kcal: 2000, protein, target: { protein: 100 } }))
    expect(weekSummary(days)).toMatchObject({ logged: 2, proteinHit: 1, proteinDays: 1 })
  })
})
