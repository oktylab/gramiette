import { useQueryClient } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { FoodSearchResults } from '@/frontend/components/foods/search/FoodSearchResults'
import { UiWaitRows, UiWaiting } from '@/frontend/components/ui'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { useAppStoredChoice } from '@/frontend/hooks/app/useAppStoredChoice'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodEntrySource, FoodWhere } from '@/frontend/utils/foods/foodEntry'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { ADD_VIEWS } from '@/frontend/features/add/config/add'
import { useAddRows } from '@/frontend/features/add/hooks/useAddRows'
import { AddKeptList } from './AddKeptList'
import { AddListHead } from './AddListHead'
import { AddNoneFoundActions } from './AddNoneFoundActions'
import { AddRecentList } from './AddRecentList'
import { foodQueries } from '@/frontend/queries/foodQueries'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddListProps {
  at: FoodWhere
  search: FoodSearch
  items: FoodItems
  onOpen: (item: FoodItem, foundBy: FoodEntrySource) => void
  onQuick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddList({ at, search, items, onOpen, onQuick }: AddListProps): ReactElement {
  const client = useQueryClient()
  const { t } = useApp()
  const [view, setView] = useAppStoredChoice(STORAGE_KEYS.addView, ADD_VIEWS, 'recent')
  const rowsOf = useAddRows({ at, items, search, onOpen })

  function openFood(id: string): void {
    client.query(foodQueries.get(id)).then(
      ({ item: food }) => onOpen(food, 'recent'),
      (error: unknown) => noticeToasts.show(apiErrorText(error, t), { bad: true }),
    )
  }

  if (search.isActive) {
    const none = <AddNoneFoundActions at={at} words={search.text} onQuick={onQuick} />
    return <FoodSearchResults search={search} items={items} row={rowsOf('search')} none={none} />
  }
  return (
    <>
      <AddListHead view={view} onPick={setView} date={at.date} />
      {view === 'library' ? (
        <UiWaiting key="library" fallback={<UiWaitRows count={8} />}>
          <AddKeptList items={items} rowsOf={rowsOf} />
        </UiWaiting>
      ) : (
        <UiWaiting key="recent" fallback={<UiWaitRows count={8} />}>
          <AddRecentList at={at} items={items} row={rowsOf('recent')} onQuick={onQuick} onFood={openFood} />
        </UiWaiting>
      )}
    </>
  )
}
