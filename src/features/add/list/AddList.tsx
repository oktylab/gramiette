'use client'
import type { ReactElement } from 'react'
import type { EntrySource, Where } from '@/components/food/log/entry'
import type { FoodSearch } from '@/components/food/search/useFoodSearch'
import type { Item } from '@/components/food/item/item'
import type { Items } from '@/components/food/item/useItems'
import { logPicked } from '@/components/food/log/logFood'
import { SearchResults } from '@/components/food/search/SearchResults'
import { Waits } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { ask } from '@/page/api/request'
import { useSave } from '@/page/api/useSave'
import { addFood } from '@/page/app/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goBack'
import { addRow, type AddRow } from './addRow'
import { KeptList } from './KeptList'
import { ListHead } from './ListHead'
import { NoneFoundActions } from './NoneFoundActions'
import { QuickRow } from './QuickRow'
import { RecentList } from './RecentList'
import { useView } from './useView'

interface AddListProps {
  at: Where
  search: FoodSearch
  items: Items
  onOpen: (item: Item, foundBy: EntrySource) => void
  onQuick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    const none = <NoneFoundActions at={at} words={search.text} onQuick={onQuick} />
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

interface Page {
  at: Where
  items: Items
  search: FoodSearch
  onOpen: (item: Item, foundBy: EntrySource) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useAddRows({ at, items, search, onOpen }: Page): (foundBy: EntrySource) => AddRow {
  const { t, user } = useApp()
  async function add(item: Item, foundBy: EntrySource): Promise<boolean> {
    const { portion, guess } = items.facts(item)
    if (search.active) search.remember()
    const isLogged = await logPicked([{ item, portion, guess }], at, { user, t }, foundBy)
    if (isLogged) {
      addFood.close()
      goHome(at.date)
    }
    return isLogged
  }
  function open(item: Item, foundBy: EntrySource): void {
    if (search.active) search.remember()
    onOpen(item, foundBy)
  }
  return (foundBy) => (item) =>
    addRow(item, {
      open: () => open(item, foundBy),
      add: () => add(item, foundBy),
    })
}
