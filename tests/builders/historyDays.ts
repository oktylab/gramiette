import type { History } from '@/contracts/history'

type HistoryDay = History['days'][number]

export function historyDay(facts: Partial<HistoryDay> = {}): HistoryDay {
  return {
    date: '2026-10-12',
    logged: true,
    entries: 3,
    meals: 3,
    water: 0,
    food: { energy: 2000 },
    mealProtein: [],
    supplements: {},
    partial: [],
    incomplete: false,
    estimatedShare: 0,
    targets: { energy: 2000, protein: 160 },
    ...facts,
  }
}
