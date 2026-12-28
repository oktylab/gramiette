import { type CopyInput, diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { removeEntries } from './removeEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function copyAll(copies: CopyInput[]): Promise<Entry[]> {
  const added: Entry[] = []
  for (const body of copies) added.push(...(await ask(diaryEntries.copy, { body })).entries)
  return added
}
