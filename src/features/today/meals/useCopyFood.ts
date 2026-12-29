import { type CopyInput, diaryEntries } from '@/contracts/diaryEntries'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { removeEntries } from '@/features/today/removeEntries'
import { copyAll } from './copyAll'

// A meal or a whole day, to one day or several. `about`: its name.
export function useCopyFood(): (copies: CopyInput[], about: string) => Promise<boolean> {
  const { t } = useApp()
  const change = useChange()
  return (copies, about) =>
    change({
      changed: diaryEntries,
      work: () => copyAll(copies),
      done: t('today.copied'),
      about,
      icon: 'copy',
      undo: removeEntries,
    })
}
