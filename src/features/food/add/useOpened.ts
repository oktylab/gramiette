import { useState } from 'react'
import {
  type EntrySource,
  type Item,
  type Items,
  type RecipeDto,
  type SheetFood,
  sheetFoodFromRecipe,
} from '@/components/food'
import { withLast } from '@/features/food/sheet/amount/withLast'
import { useApp } from '@/page/app/useApp'

interface Opened {
  /** a food, or a recipe that is one line */
  food: SheetFood | null
  /** a recipe that is logged food by food */
  split: RecipeDto | null
  foundBy: EntrySource | undefined
  open: (item: Item, foundBy: EntrySource) => void
  close: () => void
}

// The one thing that is open. A recipe that is logged food by food has a sheet of its own.
export function useOpened(items: Items): Opened {
  const { t } = useApp()
  const [opened, setOpened] = useState<{ item: Item; foundBy: EntrySource } | null>(null)
  const actions = {
    open: (item: Item, foundBy: EntrySource) => setOpened({ item, foundBy }),
    close: () => setOpened(null),
  }
  if (!opened) return { food: null, split: null, foundBy: undefined, ...actions }
  const { item, foundBy } = opened
  if (item.kind === 'recipe' && item.recipe.split) return { food: null, split: item.recipe, foundBy, ...actions }
  const food = item.kind === 'food' ? withLast(item.food, items) : sheetFoodFromRecipe(item.recipe, t)
  return { food, split: null, foundBy, ...actions }
}
