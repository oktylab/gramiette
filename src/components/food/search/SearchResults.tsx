import type { ReactNode } from 'react'
import { ErrorBox, Row, Skeleton } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { lacksAllergens } from '@/components/food/avoidedIn'
import { ItemRow, type ItemRowProps } from '@/components/food/ItemRow'
import { foodItem, type Item, itemId } from '@/components/food/items'
import type { Items } from '@/components/food/useItems'
import { barcodeIn } from './barcodeIn'
import { CodeRow } from './CodeRow'
import { ListTabs } from './ListTabs'
import { NothingFound } from './NothingFound'
import { OnlineError } from './OnlineError'
import type { FoodSearch } from './useFoodSearch'

interface Props {
  search: FoodSearch
  items: Items
  /** what the row of an item can do */
  row: (item: Item) => Omit<ItemRowProps, 'item' | 'items'>
  /** more ways out when nothing was found: buttons */
  none?: ReactNode
}

const ROW_PX = 62
const THREE_ROWS_PX = 186

// The answer to a search, one list at a time. The screen decides what a tap and the plus do.
export function SearchResults({ search, items, row, none }: Props): ReactNode {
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
