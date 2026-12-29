'use client'
import type { ReactElement } from 'react'
import { type Item, itemId, ItemRow, ownItems, useItems, useOwn } from '@/components/food'
import { Empty, ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { DeletedRow } from './DeletedRow'
import { NewTiles } from './NewTiles'

interface OwnListProps {
  query: string
  /** the recipe that stands open beside the list */
  chosenId: string | null
  onOpen: (item: Item) => void
}

// The list of Add without the plus: what can be done with one of them is behind it, so a row only opens it.
export function OwnList({ query, chosenId, onOpen }: OwnListProps): ReactElement | null {
  const { t } = useApp()
  const items = useItems()
  const { own, error, retry } = useOwn()
  if (!own) return error && <ErrorBox error={error} onRetry={retry} t={t} />

  const list = ownItems(own, query)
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
