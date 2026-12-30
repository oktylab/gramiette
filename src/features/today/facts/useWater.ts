import { drinkEntry } from '@/components/food/log/entry'
import { WATER } from '@/config/drinks'
import { diaryEntries } from '@/contracts/diaryEntries'
import { removeEntries } from '@/features/today/entry/removeEntries'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'

export function useWater(date: string): (ml: number) => Promise<boolean> {
  const { t, fmt } = useApp()
  const change = useChange()
  return (ml) =>
    change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.add, { body: drinkEntry(WATER, ml, date, t) }),
      done: t('today.added'),
      about: `${t('drinks.kind.water')}, ${fmt.volume(ml)}`,
      icon: 'glass',
      undo: ({ entry }) => removeEntries([entry]),
    })
}
