import type { Order } from '@/config/settings/food'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { useStoredChoice } from '@/page/storage/useStoredChoice'

export const VIEWS = ['recent', 'favourites'] as const
type View = (typeof VIEWS)[number]

export interface AddSettings {
  view: View
  setView: (view: View) => void
  order: Order
  /** the page opens with the cursor in the search field */
  hasKeyboard: boolean
  keep: (change: { order?: Order; keyboard?: boolean }) => void
}

export function useAddSettings(): AddSettings {
  const { user } = useApp()
  const save = usePrefs()
  const [view, setView] = useStoredChoice('portion.addView', VIEWS, 'recent')
  const { order, keyboard } = user.settings.add
  return {
    view,
    setView,
    order,
    hasKeyboard: keyboard,
    keep: (change) => void save({ settings: { add: { order, keyboard, ...change } } }),
  }
}
