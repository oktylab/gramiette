'use client'
import type { ReactElement } from 'react'
import { Waits } from '@/components/ui'
import { type EntrySource, type FoodSearch, type Item, type Items, SearchResults, type Where } from '@/components/food'
import { foods } from '@/contracts/foods'
import { ask } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { KeptList } from './KeptList'
import { ListHead } from './ListHead'
import { NothingFound } from './NothingFound'
import { QuickRow } from '@/features/food/add/quick/QuickRow'
import { RecentList } from './RecentList'
import { useAddRows } from './useAddRows'
import { useView } from './useView'

interface AddListProps {
  at: Where
  search: FoodSearch
  items: Items
  onOpen: (item: Item, foundBy: EntrySource) => void
  onQuick: () => void
}

// What was found, or without a search what was logged before.
export function AddList({ at, search, items, onOpen, onQuick }: AddListProps): ReactElement {
  const { save } = useSave()
  const [view, setView] = useView()
  const rowsOf = useAddRows({ at, items, search, onOpen })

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
  const recent = { at, items, row: rowsOf('recent'), first: <QuickRow onQuick={onQuick} />, onFood: openFood }
  return (
    <>
      <ListHead view={view} onView={setView} date={at.date} />
      {view === 'library' ? (
        <Waits key="library" name="add.library">
          <KeptList items={items} rowsOf={rowsOf} />
        </Waits>
      ) : (
        <Waits key="recent" name="add.recent">
          <RecentList {...recent} />
        </Waits>
      )}
    </>
  )
}
