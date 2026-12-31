import { type ReactElement, useState } from 'react'
import { FoodSearchResults } from '@/frontend/components/foods/search/FoodSearchResults'
import { UiLater, UiSearchField } from '@/frontend/components/ui'
import { useFoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodPicking } from '@/frontend/schemas/foods/foodPicking'
import type { FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { FoodLastEaten } from './FoodLastEaten'
import { FoodScanButton } from './FoodScanButton'
import { FoodScanPane } from './FoodScanPane'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPickerBodyProps extends FoodPicking {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPickerBody(props: FoodPickerBodyProps): ReactElement {
  const { initialQuery = '', onPick, onAdd, chosen, without, canScan } = props
  const found = useFoodSearch(initialQuery)
  const items = useFoodItems()
  const [isScanning, setIsScanning] = useState(false)
  const search = { ...found, items: found.items.filter(({ id }) => id !== without) }

  const rowOf = (item: FoodItem): FoodRowActs => ({
    onOpen: () => onPick(item),
    ...(onAdd && { onAdd: () => onAdd(item, items.facts(item).portion), isIn: chosen?.has(item.id) ?? false }),
  })
  return (
    <>
      <UiSearchField
        look="sheet"
        hasFocus={!onAdd}
        value={search.q}
        onChange={search.setQ}
        end={canScan && <FoodScanButton isScanning={isScanning} onClick={() => setIsScanning(!isScanning)} />}
      />
      {isScanning && (
        <FoodScanPane
          onClose={() => setIsScanning(false)}
          onFood={(food) => {
            setIsScanning(false)
            onPick(food)
          }}
        />
      )}
      {!isScanning && !search.isActive && (
        <UiLater>
          <FoodLastEaten items={items} row={rowOf} />
        </UiLater>
      )}
      {!isScanning && search.isActive && <FoodSearchResults search={search} items={items} row={rowOf} />}
    </>
  )
}
