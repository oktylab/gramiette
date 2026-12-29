'use client'
import type { ReactElement } from 'react'
import { type EntrySource, type Item, itemId, ItemRow, type Items, ownItems, useOwn } from '@/components/food'
import { ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { AddRow } from './addRow'
import { NewRow } from './NewRow'

interface KeptListProps {
  items: Items
  rowsOf: (foundBy: EntrySource) => AddRow
  isChoosing: boolean
}

// Everything the person made or gave a star.
export function KeptList({ items, rowsOf, isChoosing }: KeptListProps): ReactElement | null {
  const { t } = useApp()
  const { own, error, retry } = useOwn()
  if (!own) return error && <ErrorBox error={error} onRetry={retry} t={t} />

  const foundBy = (item: Item): EntrySource => {
    if (item.kind === 'recipe') return 'recipe'
    return items.favourites.ids.has(item.food.id) ? 'favourite' : 'custom'
  }
  return (
    <div className="sect-b">
      {!isChoosing && <NewRow />}
      {ownItems(own).map((item) => (
        <ItemRow key={itemId(item)} item={item} items={items} {...rowsOf(foundBy(item))(item)} />
      ))}
    </div>
  )
}
