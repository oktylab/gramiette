'use client'
import type { ReactElement } from 'react'
import { type Item, itemId } from '@/components/food/item/item'
import { ItemRow } from '@/components/food/row/ItemRow'
import { ownItems } from '@/components/food/item/ownItems'
import { useItems } from '@/components/food/item/useItems'
import { useOwn } from '@/components/food/item/useOwn'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { DeletedRow } from './DeletedRow'
import { NewTiles } from './NewTiles'

interface OwnListProps {
  query: string
  chosenId: string | null
  onOpen: (item: Item) => void
}

export function OwnList({ query, chosenId, onOpen }: OwnListProps): ReactElement {
  const { t } = useApp()
  const items = useItems()
  const list = ownItems(useOwn(), query)
  return (
    <>
      {!query && <NewTiles />}
      {!list.length && (
        <Empty icon={query ? 'magnifier' : 'books'} title={t(query ? 'library.nothing' : 'library.empty')} />
      )}
      {!!list.length && (
        <div className="sect-b">
          {list.map((item) => (
            <div key={itemId(item)} className={itemId(item) === chosenId ? 'lib-row lib-chosen' : 'lib-row'}>
              <ItemRow item={item} items={items} onOpen={() => onOpen(item)} />
            </div>
          ))}
        </div>
      )}
      {!query && <DeletedRow />}
    </>
  )
}
