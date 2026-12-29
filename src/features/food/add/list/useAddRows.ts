import { useRouter } from 'next/navigation'
import { type EntrySource, type FoodSearch, type Item, type Items, logPicked, type Where } from '@/components/food'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goHome'
import { type AddRow, addRow } from './addRow'

interface Page {
  at: Where
  items: Items
  search: FoodSearch
  onOpen: (item: Item, foundBy: EntrySource) => void
}

export function useAddRows({ at, items, search, onOpen }: Page): (foundBy: EntrySource) => AddRow {
  const { t, user } = useApp()
  const router = useRouter()
  async function add(item: Item, foundBy: EntrySource): Promise<boolean> {
    const { portion, guess } = items.facts(item)
    if (search.active) search.remember()
    const isLogged = await logPicked([{ item, portion, guess }], at, { user, t }, foundBy)
    if (isLogged) {
      addFood.close()
      goHome(router, at.date)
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
