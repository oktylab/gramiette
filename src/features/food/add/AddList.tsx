'use client'
import type { ReactElement } from 'react'
import { type EntrySource, type FoodSearch, type Item, type Items, SearchResults, type Where } from '@/components/food'
import { foods } from '@/contracts/foods'
import { ask } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { FavouriteList } from './FavouriteList'
import { ListHead } from './ListHead'
import { NothingFound } from './NothingFound'
import { QuickRow } from './QuickRow'
import { RecentList } from './RecentList'
import { useAddRows } from './useAddRows'
import type { AddSettings } from './useAddSettings'
import type { Choosing } from './useChoosing'

interface AddListProps {
  at: Where
  search: FoodSearch
  items: Items
  choosing: Choosing
  settings: AddSettings
  onOpen: (item: Item, foundBy: EntrySource) => void
  onQuick: () => void
}

// What was found, or without a search what was logged before.
export function AddList({ at, search, items, choosing, settings, onOpen, onQuick }: AddListProps): ReactElement {
  const { save } = useSave()
  const rowsOf = useAddRows({ at, items, search, choosing, onOpen })

  function openFood(id: string): void {
    void save(async () => {
      const { food } = await ask(foods.get, { params: { id } })
      onOpen({ kind: 'food', food }, 'recent')
    })
  }

  if (search.active) {
    const none = <NothingFound at={at} words={search.text} onQuick={onQuick} />
    return <SearchResults search={search} items={items} row={rowsOf('search')} none={none} />
  }
  const hasFavourites = items.favourites.ids.size > 0
  const quick = !choosing.isOn && <QuickRow onQuick={onQuick} />
  return (
    <>
      <ListHead settings={settings} date={at.date} hasFavourites={hasFavourites} />
      {hasFavourites && settings.view === 'favourites' ? (
        <FavouriteList items={items} row={rowsOf('favourite')} first={quick} />
      ) : (
        <RecentList
          order={settings.order}
          at={at}
          items={items}
          row={rowsOf('recent')}
          isChoosing={choosing.isOn}
          first={quick}
          onFood={openFood}
        />
      )}
    </>
  )
}
