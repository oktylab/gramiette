import type { ReactElement, ReactNode } from 'react'
import { OwnPlace } from '@/components/ui'
import { foodItem, type Item } from '@/components/food/item/items'
import type { Items } from '@/components/food/item/useItems'
import type { ItemRowProps } from '@/components/food/row/ItemRow'
import { barcodeIn } from './online/barcodeIn'
import { CodeRow } from './online/CodeRow'
import { ListTabs } from './filter/ListTabs'
import { FoundRows } from './FoundRows'
import type { FoodSearch } from './useFoodSearch'

export interface SearchResultsProps {
  search: FoodSearch
  items: Items
  /** what the row of an item can do */
  row: (item: Item) => Omit<ItemRowProps, 'item' | 'items'>
  /** more ways out when nothing was found: buttons */
  none?: ReactNode
}

// The answer to a search, one list at a time. The screen decides what a tap and the plus do.
export function SearchResults(props: SearchResultsProps): ReactElement {
  const { search, row } = props
  const code = barcodeIn(search.text)
  return (
    <div className="grid gap-[var(--gap)]" aria-live="polite">
      {code && <CodeRow key={code} code={code} onFood={(food) => row(foodItem(food)).onOpen?.()} />}
      {!code && search.tabs.length > 0 && <ListTabs search={search} />}
      <OwnPlace>
        <FoundRows {...props} hasCode={!!code} />
      </OwnPlace>
    </div>
  )
}
