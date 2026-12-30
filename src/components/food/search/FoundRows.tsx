import type { ReactElement } from 'react'
import { lacksAllergens } from '@/components/food/item/avoided'
import { type Item, itemId } from '@/components/food/item/item'
import { ItemRow } from '@/components/food/row/ItemRow'
import { MovingMark, Row } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { NothingFound } from './NothingFound'
import { OnlineError } from './OnlineError'
import type { SearchResultsProps } from './SearchResults'

interface FoundRowsProps extends SearchResultsProps {
  hasCode: boolean
}

export function FoundRows({ search, items, row, none, hasCode }: FoundRowsProps): ReactElement {
  const { t, user } = useApp()
  const { online, query } = search
  useData(foods.list, query && { query })
  function noteOn(item: Item): string | undefined {
    const isAsked = search.filters.safe && user.settings.allergens.length > 0
    return isAsked && lacksAllergens(item) ? t('allergen.notStated') : undefined
  }
  const isEmpty = !search.items.length && !online.busy && !online.error && !hasCode
  return (
    <>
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
      {online.busy && <MovingMark says={t('food.online')} size={36} />}
      <OnlineError online={online} />
      {isEmpty && <NothingFound words={search.text}>{none}</NothingFound>}
    </>
  )
}
