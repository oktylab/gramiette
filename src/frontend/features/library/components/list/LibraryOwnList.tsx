import type { ReactElement } from 'react'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import { UiEmpty, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodOwned } from '@/frontend/hooks/foods/item/useFoodOwned'
import { useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UI_LINE_LOOKS } from '@/frontend/config/ui/uiRows'
import { type FoodItem, ownItems } from '@/frontend/utils/foods/foodItem'
import { LibraryDeletedRow } from './LibraryDeletedRow'
import { FoodNewRows } from '@/frontend/components/foods/row/FoodNewRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryOwnListProps {
  query: string
  chosenId: string | null
  onOpen: (item: FoodItem) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryOwnList({ query, chosenId, onOpen }: LibraryOwnListProps): ReactElement {
  const { t } = useApp()
  const items = useFoodItems()
  const list = ownItems(useFoodOwned(), query)
  return (
    <>
      {!query && <FoodNewRows />}
      {!list.length && (
        <UiEmpty icon={query ? 'magnifier' : 'books'} title={t(query ? 'library.nothing' : 'library.empty')} />
      )}
      {!!list.length && (
        <UiPanel>
          {list.map((item) => (
            <div
              key={item.id}
              className={uiLooks('relative', UI_LINE_LOOKS.picture, item.id === chosenId && 'bg-card-2')}
            >
              <FoodItemRow item={item} items={items} onOpen={() => onOpen(item)} />
            </div>
          ))}
        </UiPanel>
      )}
      {!query && <LibraryDeletedRow />}
    </>
  )
}
