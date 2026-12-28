import { describe, expect, it } from 'vitest'
import { type Planned, ringDay, type RingFacts } from '@/rules/analytics/ringDay'

const MONDAY = '2026-10-05'
const NOTHING: RingFacts = { entries: [], doses: [], stack: [], targets: null }

const meal = (nutrients: RingFacts['entries'][number]['nutrients']): RingFacts['entries'][number] => ({
  name: 'Rice',
  mealSlot: 'lunch',
  nutrients,
  flags: {},
  amount: 1,
  unit: 'serving',
  equivalentQuantity: null,
  equivalentUnit: null,
})
const twiceADay: Planned = {
  supplementId: 'a',
  active: true,
  schedule: { times: ['08:00', '20:00'], days: [], servings: 1 },
  since: '2026-10-01',
  past: [],
}
const dose = (supplementId: string, protein?: number): RingFacts['doses'][number] => ({
  supplementId,
  countsTowardTotals: true,
  nutrients: protein === undefined ? {} : { protein },
})

describe('the rings of a day', () => {
  it('of an empty day hold nothing', () => {
    expect(ringDay(MONDAY, NOTHING)).toEqual({ date: MONDAY, logged: false, values: {}, targets: {}, partial: [] })
  })

  it('add supplements to the food, and a label that is silent does not make the food partial', () => {
    const targets = { energy: 2000, water: 2500, sugars: 50 }
    const day = ringDay(MONDAY, {
      ...NOTHING,
      entries: [meal({ energy: 700, protein: 30 }), meal({ energy: 100 })],
      doses: [dose('a', 25), dose('a')],
      targets,
    })
    expect(day.values).toEqual({ energy: 800, protein: 55 })
    expect(day.partial).toEqual(['protein'])
    expect(day.targets).toEqual({ energy: 2000, water: 2500 })
  })

  it('leave out a supplement the person does not count', () => {
    const doses = [{ ...dose('a', 25), countsTowardTotals: false }]
    expect(ringDay(MONDAY, { ...NOTHING, doses }).values).toEqual({})
  })

  it('count the doses taken against the doses due, and no more than were due', () => {
    const taken = (n: number): unknown => {
      const doses = Array.from({ length: n }, () => dose('a'))
      const { values, targets } = ringDay(MONDAY, { ...NOTHING, doses, stack: [twiceADay] })
      return [values.supplements, targets.supplements]
    }
    expect([taken(0), taken(1), taken(3)]).toEqual([
      [0, 2],
      [1, 2],
      [2, 2],
    ])
  })

  it('count the doses of the plan of that day', () => {
    const past = [{ until: MONDAY, active: true, schedule: { times: ['08:00'], days: [], servings: 1 } }]
    const dueOn = (date: string): unknown =>
      ringDay(date, { ...NOTHING, stack: [{ ...twiceADay, past }] }).targets.supplements
    expect([dueOn(MONDAY), dueOn('2026-10-06')]).toEqual([1, 2])
  })

  it.each<[string, Partial<Planned>]>([
    ['paused', { active: false }],
    ['without a schedule', { schedule: null }],
    ['for Tuesdays only', { schedule: { times: ['08:00'], days: [2], servings: 1 } }],
    ['that joined a day later', { since: '2026-10-06' }],
  ])('have no dose due of a supplement %s', (_, more) => {
    expect(ringDay(MONDAY, { ...NOTHING, stack: [{ ...twiceADay, ...more }] }).targets).toEqual({})
  })
})
