import { activities, type ActivityLine } from '@/contracts/activities'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { titleOf } from './titleOf'

// Gone at once, and one tap brings all of it back, its way as well. False when it is still there.
export function useRemoveActivity(): (item: ActivityLine) => Promise<boolean> {
  const { t } = useApp()
  const change = useChange()
  return async (item) => {
    const { id } = item
    const { item: whole } = await ask(activities.get, { params: { id } })
    const { kcal: _kcal, ...before } = whole
    return !!(await change({
      changed: activities,
      work: () => ask(activities.remove, { params: { id } }),
      done: t('common.deleted'),
      about: titleOf(item, t),
      icon: 'trash',
      undo: () => ask(activities.putBack, { body: before }),
    }))
  }
}
