import type { ReactElement, ReactNode } from 'react'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import { UiMovingMark, UiRow, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import { lacksAllergens } from '@/frontend/utils/foods/foodAvoided'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { FoodListAwaited } from './FoodListAwaited'
import { FoodNothingFound } from './FoodNothingFound'
import { FoodOnlineError } from './FoodOnlineError'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodFoundRowsProps {
  search: FoodSearch
  items: FoodItems
  row: (item: FoodItem) => FoodRowActs
  none?: ReactNode
  hasCode: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodFoundRows({ search, items, row, none, hasCode }: FoodFoundRowsProps): ReactElement {
  const { t, user } = useApp()
  const { online, query } = search

  function noteOn(item: FoodItem): string | undefined {
    const isAsked = search.filters.safe && user.settings.allergens.length > 0
    return isAsked && lacksAllergens(item) ? t('allergen.notStated') : undefined
  }

  const isEmpty = !search.items.length && !online.isBusy && !online.error && !hasCode
  return (
    <>
      {query && <FoodListAwaited asked={query} />}
      {search.items.length > 0 && (
        <UiPanel>
          {search.items.map((item) => (
            <FoodItemRow
              key={item.id}
              item={item}
              items={items}
              isMarked
              hasProtein={search.filters.protein}
              note={noteOn(item)}
              {...row(item)}
            />
          ))}
          {search.hasMore && <UiRow title={t('food.showMore')} onClick={search.loadMore} />}
        </UiPanel>
      )}
      {online.isBusy && <UiMovingMark says={t('food.online')} size={36} />}
      <FoodOnlineError online={online} />
      {isEmpty && <FoodNothingFound words={search.text}>{none}</FoodNothingFound>}
    </>
  )
}
