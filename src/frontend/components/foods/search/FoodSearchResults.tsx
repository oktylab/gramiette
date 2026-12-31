import type { ReactElement, ReactNode } from 'react'
import { UiWaiting } from '@/frontend/components/ui'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import { barcodeIn } from '@/frontend/utils/foods/foodFilters'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { FoodCodeRow } from './FoodCodeRow'
import { FoodFoundRows } from './FoodFoundRows'
import { FoodListTabs } from './FoodListTabs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodSearchResultsProps {
  search: FoodSearch
  items: FoodItems
  row: (item: FoodItem) => FoodRowActs
  none?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodSearchResults(props: FoodSearchResultsProps): ReactElement {
  const { search, row } = props
  const code = barcodeIn(search.text)
  return (
    <div className="grid gap-group" aria-live="polite">
      {code && <FoodCodeRow key={code} code={code} onFood={(food) => row(food).onOpen?.()} />}
      {!code && search.tabs.length > 0 && <FoodListTabs search={search} />}
      <UiWaiting>
        <FoodFoundRows {...props} hasCode={!!code} />
      </UiWaiting>
    </div>
  )
}
