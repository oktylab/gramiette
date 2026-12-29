'use client'
import type { ReactElement } from 'react'
import { type Item, useItems } from '@/components/food'
import { Empty, ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { DeletedRow } from './DeletedRow'
import { NewTiles } from './NewTiles'
import { ownItems } from './ownItems'
import { OwnSection } from './OwnSection'
import { useOwn } from './useOwn'

interface OwnListProps {
  query: string
  /** the recipe that stands open beside the list */
  chosenId: string | null
  onOpen: (item: Item) => void
}

// The recipes, then the foods. With words typed, only what they find.
export function OwnList({ query, chosenId, onOpen }: OwnListProps): ReactElement | null {
  const { t } = useApp()
  const items = useItems()
  const { own, error, retry } = useOwn()
  if (error) return <ErrorBox error={error} onRetry={retry} t={t} />
  if (!own) return null

  const { recipes, foods } = ownItems(own, query)
  const isEmpty = !recipes.length && !foods.length
  const section = { items, isWhole: !!query, chosenId, onOpen }
  return (
    <>
      {!query && <NewTiles />}
      {isEmpty && <Empty icon={query ? 'magnifier' : 'books'} title={t(query ? 'library.nothing' : 'library.empty')} />}
      <OwnSection title={t('library.recipes')} list={recipes} {...section} />
      <OwnSection title={t('library.foods')} list={foods} {...section} />
      {!query && <DeletedRow />}
    </>
  )
}
