import { describe, expect, it } from 'vitest'
import { averagesBy } from '@/rules/analytics/averages'
import { consistency } from '@/rules/analytics/consistency'
import { type HistoryDay, historyDay, type HistoryEntry } from '@/rules/analytics/historyDay'

const entry = (mealSlot: string, nutrients: HistoryEntry['nutrients'], estimated = false): HistoryEntry => ({
  date: '2026-10-05',
  name: 'Rice',
  mealSlot,
  nutrients,
  flags: {},
  estimated,
  amount: 1,
  unit: 'serving',
  equivalentQuantity: null,
  equivalentUnit: null,
})
const day = (date: string, entries: HistoryEntry[]): HistoryDay => historyDay(date, entries, null)

describe('one day', () => {
  it('adds up food, and a nutrient some food does not state is the least it can be', () => {
    const lunch = entry('lunch', { energy: 600, protein: 30 })
    const glass = { ...entry('drinks', { energy: 100 }, true), amount: 250, unit: 'ml' }
    const targets = { energy: 2400 }
    expect(historyDay('2026-10-05', [lunch, glass], targets)).toEqual({
      date: '2026-10-05',
      logged: true,
      entries: 2,
      meals: 1,
      water: 250,
      food: { energy: 700, protein: 30 },
      mealProtein: [30],
      partial: ['protein'],
      incomplete: false,
      estimatedShare: 0.5,
      targets,
    })
  })

  it('is incomplete when the energy of some food is not known, but not when nothing was logged', () => {
    expect(day('2026-10-05', [entry('lunch', { protein: 5 })]).incomplete).toBe(true)
    expect(day('2026-10-05', [entry('lunch', { energy: 5 }), entry('lunch', {})]).incomplete).toBe(true)
    expect(day('2026-10-05', []).incomplete).toBe(false)
  })
})

describe('averages', () => {
  it('rest on the logged days that know the nutrient', () => {
    const days = [
      day('2026-10-05', [entry('lunch', { energy: 2000, protein: 100 })]),
      day('2026-10-06', []),
      day('2026-10-07', [entry('lunch', { energy: 1000 })]),
    ]
    expect(averagesBy(() => '2026-10', days)).toEqual([
      { period: '2026-10', days: 3, loggedDays: 2, incompleteDays: 0, average: { energy: 1500, protein: 100 } },
    ])
  })
})

describe('consistency', () => {
  const eaten = [entry('lunch', { energy: 1 })]
  const streakOf = (logged: boolean[]): number =>
    consistency(logged.map((was, i) => day(`2026-10-0${i + 1}`, was ? eaten : []))).currentStreak

  it('counts a streak back from the last day, which may still be empty', () => {
    expect(streakOf([true, false, true, true])).toBe(2)
    expect(streakOf([false, true, true, false])).toBe(2)
    expect(streakOf([true, true, false, false])).toBe(0)
    expect(streakOf([true])).toBe(1)
    expect(streakOf([])).toBe(0)
  })

  it('gives the share of logged days and the meals of one', () => {
    const days = [day('2026-10-01', [...eaten, entry('dinner', { energy: 1 })]), day('2026-10-02', [])]
    expect(consistency(days)).toMatchObject({ days: 2, loggedDays: 1, share: 0.5, averageMealsPerLoggedDay: 2 })
  })
})
