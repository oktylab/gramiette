import type { ReactElement } from 'react'
import { UiPanel } from '@/frontend/components/ui'
import { FoodNewRow } from '@/frontend/components/foods/row/FoodNewRow'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodOwned } from '@/frontend/hooks/foods/item/useFoodOwned'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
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
  const { t } = useApp()
  const own = useFoodOwned()
  const foundBy = ({ id }: FoodItem): FoodEntrySource => (items.favourites.ids.has(id) ? 'favourite' : 'custom')
  const kinds = [
    { label: t('food.create'), icon: 'apple', onClick: () => openPage('/contribute') },
    { label: t('food.createRecipe'), icon: 'bowl', onClick: () => openPage('/recipes/new') },
  ]
  return (
    <UiPanel>
      <FoodNewRow icon="plus" title={t('food.createAny')} items={kinds} />
      {ownItems(own).map((item) => (
        <FoodItemRow key={item.id} item={item} items={items} {...rowsOf(foundBy(item))(item)} />
      ))}
    </UiPanel>
  )
}
