import { stack, type StackChange, type StackItem } from '@/contracts/stack'
import type { SupplementSchedule } from '@/domain/supplements'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { useFeltChange } from './useFeltChange'

export interface StackActions {
  add: (supplementId: string, schedule: SupplementSchedule | null) => Promise<boolean>
  change: (item: StackItem, to: StackChange) => Promise<boolean>
  /** not taken now, but still there with its times */
  pause: (item: StackItem) => Promise<boolean>
  remove: (item: StackItem) => Promise<boolean>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useStackActions(): StackActions {
  const { t } = useApp()
  const change = useFeltChange()
  return {
    add: (supplementId, schedule) =>
      change({ changed: stack, work: () => ask(stack.save, { body: { supplementId, schedule } }) }),
    change: (item, to) => change({ changed: stack, work: () => changeLine(item.id, to) }),
    pause: ({ id }) =>
      change({
        changed: stack,
        work: () => changeLine(id, { active: false }),
      }),
    remove: (item) =>
      change({
        changed: stack,
        work: () => ask(stack.remove, { params: { id: item.id } }),
        done: t('common.removed'),
        about: item.supplement.name,
        icon: 'minus',
        undo: () => ask(stack.restore, { body: item }),
      }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function changeLine(id: string, body: StackChange): Promise<unknown> {
  return ask(stack.update, { params: { id }, body })
}
