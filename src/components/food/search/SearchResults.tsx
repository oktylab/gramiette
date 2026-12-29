import type { ReactElement, ReactNode } from 'react'
import { ErrorBox, Row, Skeleton } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { lacksAllergens } from '@/components/food/item/avoidedIn'
import { ItemRow, type ItemRowProps } from '@/components/food/row/ItemRow'
import { foodItem, type Item, itemId } from '@/components/food/item/items'
import type { Items } from '@/components/food/item/useItems'
import { barcodeIn } from './online/barcodeIn'
import { CodeRow } from './online/CodeRow'
import { ListTabs } from './filter/ListTabs'
import { NothingFound } from './NothingFound'
import { OnlineError } from './online/OnlineError'
import type { FoodSearch } from './useFoodSearch'
import { ROW_PX, THREE_ROWS_PX } from './SearchResults.const'

interface SearchResultsProps {
  search: FoodSearch
  items: Items
  /** what the row of an item can do */
  row: (item: Item) => Omit<ItemRowProps, 'item' | 'items'>
  /** more ways out when nothing was found: buttons */
  none?: ReactNode
}

// The answer to a search, one list at a time. The screen decides what a tap and the plus do.
export function SearchResults({ search, items, row, none }: SearchResultsProps): ReactElement {
  const { t, user } = useApp()
  const { online } = search
  if (search.error) return <ErrorBox error={search.error} onRetry={() => void search.retry()} t={t} />
  const code = barcodeIn(search.text)
  function noteOn(item: Item): string | undefined {
    const isAsked = search.filters.safe && user.settings.allergens.length > 0
    return isAsked && lacksAllergens(item) ? t('allergen.notStated') : undefined
  }
  const isEmpty = !search.items.length && !search.waiting && !online.busy && !online.error && !code
  return (
    <div className="grid gap-[var(--gap)]" aria-live="polite">
      {code && <CodeRow key={code} code={code} onFood={(food) => row(foodItem(food)).onOpen?.()} />}
      {!code && search.tabs.length > 0 && <ListTabs search={search} />}
      {search.items.length > 0 && (
        <div className="sect-b">
          {search.items.map((item) => (
            <ItemRow
              key={item.kind + itemId(item)}
              item={item}
              items={items}
              marked
              protein={search.filters.protein}
              note={noteOn(item)}
              {...row(item)}
            />
          ))}
          {search.hasMore && <Row title={t('food.showMore')} onClick={() => void search.loadMore()} />}
        </div>
      )}
      {(online.busy || search.waiting) && <Skeleton height={search.items.length ? ROW_PX : THREE_ROWS_PX} gap={0} />}
      <OnlineError online={online} />
      {isEmpty && <NothingFound words={search.text}>{none}</NothingFound>}
    </div>
  )
}
