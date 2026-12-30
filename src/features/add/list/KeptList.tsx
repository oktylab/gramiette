'use client'
import type { ReactElement } from 'react'
import type { EntrySource } from '@/components/food/log/entry'
import { type Item, itemId } from '@/components/food/item/item'
import { ItemRow } from '@/components/food/row/ItemRow'
import type { Items } from '@/components/food/item/useItems'
import { ownItems } from '@/components/food/item/ownItems'
import { useOwn } from '@/components/food/item/useOwn'
import type { AddRow } from './addRow'
import { NewRow } from './NewRow'

interface KeptListProps {
  items: Items
  rowsOf: (foundBy: EntrySource) => AddRow
}

export function KeptList({ items, rowsOf }: KeptListProps): ReactElement {
  const own = useOwn()
  const foundBy = (item: Item): EntrySource => {
    if (item.kind === 'recipe') return 'recipe'
    return items.favourites.ids.has(item.food.id) ? 'favourite' : 'custom'
  }
  return (
    <div className="sect-b">
      <NewRow />
      {ownItems(own).map((item) => (
        <ItemRow key={itemId(item)} item={item} items={items} {...rowsOf(foundBy(item))(item)} />
      ))}
    </div>
  )
}
