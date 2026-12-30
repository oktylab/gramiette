import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { entryAgain } from './entry'

export function useRemoveEntry(): (entry: Entry) => Promise<boolean> {
  const { t } = useApp()
  const change = useChange()
  return (entry) =>
    change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.remove, { params: { id: entry.id } }),
      done: t('common.deleted'),
      about: tidyName(entry.name),
      icon: 'trash',
      undo: () => ask(diaryEntries.add, { body: entryAgain(entry) }),
    })
}
