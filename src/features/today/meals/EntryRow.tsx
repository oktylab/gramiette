import type { ReactElement, ReactNode } from 'react'
import { useRemoveEntry } from '@/components/food/log/useRemoveEntry'
import { SwipeRow } from '@/components/ui'
import { photoIdIn } from '@/domain/photos'
import { sourcesOn } from '@/config/foodSources'
import type { DayEntry } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { FoodLine } from './FoodLine'

interface EntryRowProps {
  entry: DayEntry
  sub: string
  value: ReactNode
  onOpen: () => void
}

export function EntryRow({ entry, sub, value, onOpen }: EntryRowProps): ReactElement {
  const { t, user } = useApp()
  // Whoever switched their database off is not to ask it for pictures all day.
  const hasPicture = !!photoIdIn(entry.imageUrl) || sourcesOn(user.settings.foodSources).includes('off')
  const change = useChange()
  const remove = useRemoveEntry()
  const duplicate = (): Promise<boolean> =>
    change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.duplicate, { params: { id: entry.id }, body: {} }),
    })
  return (
    <SwipeRow
      data-entry={entry.id}
      onDelete={() => void remove(entry)}
      onCopy={() => void duplicate()}
      deleteLabel={t('today.delete')}
      copyLabel={t('today.duplicate')}
    >
      <FoodLine
        name={entry.name}
        icon={entry.icon}
        pic={hasPicture ? entry.imageUrl : null}
        sub={sub}
        note={entry.nutrients.energy === undefined ? t('library.noEnergy') : null}
        value={value}
        onClick={onOpen}
      />
    </SwipeRow>
  )
}
