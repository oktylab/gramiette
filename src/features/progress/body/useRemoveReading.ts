import { type Reading, readings } from '@/contracts/readings'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'

export function useRemoveReading(): (reading: Reading, about: string) => void {
  const { t } = useApp()
  const change = useChange()
  return ({ id, ...reading }, about) =>
    void change({
      changed: readings,
      work: () => ask(readings.remove, { params: { id } }),
      done: t('common.deleted'),
      about,
      icon: 'trash',
      undo: () => ask(readings.save, { body: reading }),
    })
}
