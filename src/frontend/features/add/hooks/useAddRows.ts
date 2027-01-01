import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { foodName } from '@/frontend/utils/format/formatFoodName'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { pickedCall } from '@/frontend/services/foods/foodLogFood'
import type { FoodEntrySource, FoodWhere } from '@/frontend/utils/foods/foodEntry'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { type AddRow, addRow } from '@/frontend/features/add/utils/addRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddRowsAsked {
  at: FoodWhere
  items: FoodItems
  search: FoodSearch
  onOpen: (item: FoodItem, foundBy: FoodEntrySource) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAddRows({ at, items, search, onOpen }: AddRowsAsked): (foundBy: FoodEntrySource) => AddRow {
  const { user } = useApp()
  const { log } = useFoodLog(at)

  function add(item: FoodItem, foundBy: FoodEntrySource): Promise<boolean> {
    const { portion, isGuess } = items.facts(item)
    if (search.isActive) search.remember()
    const food = { icon: item.icon, photo: item.imageUrl }
    return log([pickedCall({ item, portion, isGuess }, at, foundBy)], foodName(item, user.locale), food)
  }

  function open(item: FoodItem, foundBy: FoodEntrySource): void {
    if (search.isActive) search.remember()
    onOpen(item, foundBy)
  }

  return (foundBy) => (item) => addRow(item, { open: () => open(item, foundBy), add: () => add(item, foundBy) })
}
