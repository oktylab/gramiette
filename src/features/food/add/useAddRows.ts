import { type EntrySource, type FoodSearch, type Item, type Items, logPicked, type Where } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import { type AddRow, addRow } from './addRow'
import type { Choosing } from './useChoosing'

interface Page {
  at: Where
  items: Items
  search: FoodSearch
  choosing: Choosing
  onOpen: (item: Item, foundBy: EntrySource) => void
}

export function useAddRows({ at, items, search, choosing, onOpen }: Page): (foundBy: EntrySource) => AddRow {
  const { t, user } = useApp()
  function add(item: Item, foundBy: EntrySource): Promise<boolean> {
    const { portion, guess } = items.facts(item)
    if (search.active) search.remember()
    return logPicked([{ item, portion, guess }], at, { user, t }, foundBy)
  }
  function open(item: Item, foundBy: EntrySource): void {
    if (search.active) search.remember()
    onOpen(item, foundBy)
  }
  return (foundBy) => (item) =>
    addRow(item, {
      isChoosing: choosing.isOn,
      isPicked: choosing.has(item),
      open: () => open(item, foundBy),
      add: () => add(item, foundBy),
      toggle: () => choosing.toggle(item, foundBy),
      startChoosing: choosing.start,
    })
}
