import type { UserSettings } from '@/config/settings/app'
import { sum } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { usualShares } from './usualShares'

interface MealSharesForm {
  meals: { id: string; name: string; percent: number }[]
  enabled: boolean
  /** percent; the shares fit when it is 100 */
  total: number
  set: (change: Partial<UserSettings['mealSplit']>) => void
  setShare: (id: string, percent: number) => void
}

export function useMealShares(): MealSharesForm {
  const { user } = useApp()
  const save = usePrefs()
  const { mealSlots, mealSplit } = user.settings
  const { enabled } = mealSplit
  const pct = Object.keys(mealSplit.pct).length ? mealSplit.pct : usualShares(mealSlots.map(({ id }) => id))
  const meals = mealSlots.map(({ id, name }) => ({ id, name, percent: pct[id] ?? 0 }))
  const set: MealSharesForm['set'] = (change) => void save({ settings: { mealSplit: { enabled, pct, ...change } } })
  return {
    meals,
    enabled,
    total: sum(meals.map(({ percent }) => percent)),
    set,
    setShare: (id, percent) => set({ pct: { ...pct, [id]: percent } }),
  }
}
