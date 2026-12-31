import { type ReactElement, useState } from 'react'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { FoodSplitSheet } from '@/frontend/components/foods/split/FoodSplitSheet'
import { UiLater } from '@/frontend/components/ui'
import { useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { AddList } from '@/frontend/features/add/components/list/AddList'
import { AddQuickSheet } from '@/frontend/features/add/components/list/AddQuickSheet'
import { useAddOpened } from '@/frontend/features/add/hooks/useAddOpened'
import { useAddSearch } from '@/frontend/features/add/hooks/useAddSearch'
import { AddSearchField } from './AddSearchField'
import { AddLastSearches } from './AddLastSearches'
import { AddOtherLogs } from './AddOtherLogs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddFoodSheetProps {
  at: FoodWhere
  words: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddFoodSheet({ at, words }: AddFoodSheetProps): ReactElement {
  const items = useFoodItems()
  const { food, split, foundBy, open, close } = useAddOpened(items.last)
  const { search, field, isSearching, begin, leave } = useAddSearch(words)
  const [isQuick, setIsQuick] = useState(false)
  return (
    <>
      <AddSearchField ref={field} at={at} search={search} isSearching={isSearching} onOpen={begin} onClose={leave} />
      {!isSearching && !search.isActive && <AddOtherLogs date={at.date} />}
      {isSearching && !search.isActive && (
        <UiLater>
          <AddLastSearches onPick={search.setQ} />
        </UiLater>
      )}
      <AddList {...{ at, search, items }} onOpen={open} onQuick={() => setIsQuick(true)} />
      <FoodSheet
        isOpen={!!food}
        isPlaced
        food={food}
        date={at.date}
        meal={at.meal}
        sourceKind={foundBy}
        onClose={close}
      />
      <FoodSplitSheet food={split} at={at} onClose={close} />
      {isQuick && <AddQuickSheet key={search.text} at={at} firstName={search.text} onClose={() => setIsQuick(false)} />}
    </>
  )
}
