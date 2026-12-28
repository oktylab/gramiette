import { useState } from 'react'
import {
  type EntrySource,
  type Item,
  type Items,
  type SavedMeal,
  type SheetFood,
  sheetFoodFromRecipe,
} from '@/components/food'
import { withLast } from '@/features/food/sheet/withLast'
import { useApp } from '@/page/app/useApp'

interface Opened {
  /** a food or a recipe */
  food: SheetFood | null
  meal: SavedMeal | null
  foundBy: EntrySource | undefined
  open: (item: Item, foundBy: EntrySource) => void
  close: () => void
}

// The one thing that is open. A saved meal has a sheet of its own.
export function useOpened(items: Items): Opened {
  const { t } = useApp()
  const [opened, setOpened] = useState<{ item: Item; foundBy: EntrySource } | null>(null)
  const actions = {
    open: (item: Item, foundBy: EntrySource) => setOpened({ item, foundBy }),
    close: () => setOpened(null),
  }
  if (!opened) return { food: null, meal: null, foundBy: undefined, ...actions }
  const { item, foundBy } = opened
  if (item.kind === 'meal') return { food: null, meal: item.meal, foundBy, ...actions }
  const food = item.kind === 'food' ? withLast(item.food, items) : sheetFoodFromRecipe(item.recipe, t)
  return { food, meal: null, foundBy, ...actions }
}
