import type { ReactElement } from 'react'
import { UiPanel } from '@/frontend/components/ui'
import { FoodNewRows } from '@/frontend/components/foods/row/FoodNewRows'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import { useFoodOwned } from '@/frontend/hooks/foods/item/useFoodOwned'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodEntrySource } from '@/frontend/utils/foods/foodEntry'
import { type FoodItem, ownItems } from '@/frontend/utils/foods/foodItem'
import type { AddRow } from '@/frontend/features/add/utils/addRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddKeptListProps {
  items: FoodItems
  rowsOf: (foundBy: FoodEntrySource) => AddRow
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddKeptList({ items, rowsOf }: AddKeptListProps): ReactElement {
  const own = useFoodOwned()
  const foundBy = ({ id }: FoodItem): FoodEntrySource => (items.favourites.ids.has(id) ? 'favourite' : 'custom')
  const listed = ownItems(own)
  return (
    <>
      <FoodNewRows />
      {listed.length > 0 && (
        <UiPanel>
          {listed.map((item) => (
            <FoodItemRow key={item.id} item={item} items={items} {...rowsOf(foundBy(item))(item)} />
          ))}
        </UiPanel>
      )}
    </>
  )
}
