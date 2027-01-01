import { useMutation } from '@tanstack/react-query'
import type { ReactElement, ReactNode } from 'react'
import { sourcesOn } from '@/shared/calculations/foods/foodSources'
import type { DayEntry } from '@/shared/schemas/diary/diary'
import { photoIdIn } from '@/shared/utils/photoAddress'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { UiSwipeRow } from '@/frontend/components/ui'
import { TODAY_CARRIED_LOOK, TODAY_ENTRY_LOOK } from '@/frontend/features/today/config/today'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodEntryRemove } from '@/frontend/hooks/foods/log/useFoodEntryRemove'
import { diaryMutations } from '@/frontend/queries/diaryMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayEntryRowProps {
  entry: DayEntry
  sub: string
  value: ReactNode
  onOpen: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayEntryRow({ entry, sub, value, onOpen }: TodayEntryRowProps): ReactElement {
  const { t, user } = useApp()
  const { id, name, icon, imageUrl, nutrients } = entry
  const hasPicture = !!photoIdIn(imageUrl) || sourcesOn(user.settings.foodSources).includes('off')
  const picture = hasPicture ? imageUrl : null
  const remove = useFoodEntryRemove()
  const { mutate: duplicate } = useMutation(diaryMutations.duplicate())
  return (
    <UiSwipeRow
      as={<div className={TODAY_CARRIED_LOOK} data-entry={id} />}
      start={{ icon: 'copy', label: t('common.duplicate'), run: () => duplicate(id) }}
      end={{ icon: 'trash', label: t('common.delete'), run: () => remove(entry), isRemoval: true }}
    >
      <button type="button" className={TODAY_ENTRY_LOOK} onClick={onOpen}>
        <FoodPic key={picture} src={picture} icon={icon} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 leading-1.3">{name}</span>
          {sub && <span className="block text-14 wrap-anywhere text-label-2">{sub}</span>}
          {nutrients.energy === undefined && (
            <span className="block text-14 wrap-anywhere text-label-2">{t('library.noEnergy')}</span>
          )}
        </span>
        {value !== null && <span className="flex-none text-end tabular-nums">{value}</span>}
      </button>
    </UiSwipeRow>
  )
}
