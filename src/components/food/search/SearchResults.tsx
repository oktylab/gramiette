import type { ReactElement, ReactNode } from 'react'
import { foodItem, type Item } from '@/components/food/item/item'
import type { Items } from '@/components/food/item/useItems'
import type { ItemRowProps } from '@/components/food/row/ItemRow'
import { OwnPlace } from '@/components/ui'
import { CodeRow } from './CodeRow'
import { barcodeIn } from './foodFilters'
import { FoundRows } from './FoundRows'
import { ListTabs } from './ListTabs'
import type { FoodSearch } from './useFoodSearch'

export interface SearchResultsProps {
  search: FoodSearch
  items: Items
  row: (item: Item) => Omit<ItemRowProps, 'item' | 'items'>
  none?: ReactNode
}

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
