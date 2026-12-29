'use client'
import type { ReactElement } from 'react'
import { type Item, itemId, ItemRow, useItems } from '@/components/food'
import { CreateMenu, Empty, ErrorBox, Menu, Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { type ORDERS, ownItems, SHOWS } from './ownItems'
import { useCreateMenu } from './useCreateMenu'
import { useOwn } from './useOwn'

interface OwnListProps {
  query: string
  order: (typeof ORDERS)[number]
  /** the recipe that stands open beside the list */
  chosenId: string | null
  onOpen: (item: Item) => void
}

// What can be done with one of them is behind it, so a row only opens it.
export function OwnList({ query, order, chosenId, onOpen }: OwnListProps): ReactElement | null {
  const { t } = useApp()
  const items = useItems()
  const create = useCreateMenu()
  const { own, error, retry } = useOwn()
  const [chosenShow, setShow] = useStoredChoice('app-library-show', SHOWS, 'all')
  if (error) return <ErrorBox error={error} onRetry={retry} t={t} />
  if (!own) return null

  if (!own.foods.length && !own.recipes.length) {
    const button = (
      <Menu items={create} label={t('library.create')} className="btn primary">
        {t('library.create')}
      </Menu>
    )
    return <Empty icon="books" title={t('library.empty')} action={button} />
  }
  const hasBoth = own.foods.length > 0 && own.recipes.length > 0
  const shown = ownItems(own, { show: hasBoth ? chosenShow : 'all', order, query })
  return (
    <>
      {hasBoth && (
        <div className="lib-seg">
          <Segmented
            value={chosenShow}
            onChange={setShow}
            label={t('library.show')}
            options={SHOWS.map((value) => ({ value, label: t(`library.show.${value}`) }))}
          />
        </div>
      )}
      {!query && <CreateMenu title={t('library.create')} items={create} />}
      {!shown.length && <Empty icon="magnifier" title={t('library.nothing')} />}
      {shown.length > 0 && (
        <div className="sect-b">
          {shown.map((item) => (
            <div key={itemId(item)} className={itemId(item) === chosenId ? 'lib-row lib-chosen' : 'lib-row'}>
              <ItemRow item={item} items={items} marked={item.kind === 'recipe'} onOpen={() => onOpen(item)} />
            </div>
          ))}
        </div>
      )}
    </>
  )
}
