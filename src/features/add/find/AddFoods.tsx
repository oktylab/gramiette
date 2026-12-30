import { type ReactElement, type RefObject, useEffect, useRef, useState } from 'react'
import type { EntrySource, Where } from '@/components/food/log/entry'
import { type FoodSearch, useFoodSearch } from '@/components/food/search/useFoodSearch'
import type { Item, RecipeDto } from '@/components/food/item/item'
import { type Items, useItems } from '@/components/food/item/useItems'
import { type SheetFood, sheetFoodFromRecipe, withLast } from '@/components/food/item/sheetFood'
import { FoodSheet } from '@/components/food/sheet/FoodSheet'
import { SplitSheet } from '@/components/food/split/SplitSheet'
import { Later } from '@/components/ui'
import { AddList } from '@/features/add/list/AddList'
import { QuickSheet } from '@/features/add/quick/QuickSheet'
import { useApp } from '@/page/app/useApp'
import { openThings } from '@/page/gestures/pages/openThings'
import { AddField } from './AddField'
import { LastSearches } from './LastSearches'
import { OtherLogs } from './OtherLogs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddFoods({ at, words }: { at: Where; words: string }): ReactElement {
  const items = useItems()
  const { food, split, foundBy, open, close } = useOpened(items)
  const { search, field, isSearching, begin, leave } = useSearching(words)
  const [isQuick, setQuick] = useState(false)
  return (
    <div className="fadd">
      <AddField ref={field} at={at} search={search} isSearching={isSearching} onOpen={begin} onLeave={leave} />
      {!isSearching && !search.active && <OtherLogs date={at.date} />}
      {isSearching && !search.active && (
        <Later>
          <LastSearches onSearch={search.setQ} />
        </Later>
      )}
      <AddList {...{ at, search, items }} onOpen={open} onQuick={() => setQuick(true)} />
      <FoodSheet open={!!food} placed food={food} date={at.date} meal={at.meal} sourceKind={foundBy} onClose={close} />
      <SplitSheet recipe={split} at={at} onClose={close} />
      <QuickSheet open={isQuick} onClose={() => setQuick(false)} at={at} name={search.text} />
    </div>
  )
}

interface Opened {
  food: SheetFood | null
  split: RecipeDto | null
  foundBy: EntrySource | undefined
  open: (item: Item, foundBy: EntrySource) => void
  close: () => void
}

interface Searching {
  search: FoodSearch
  field: RefObject<HTMLInputElement | null>
  isSearching: boolean
  begin: () => void
  leave: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useOpened(items: Items): Opened {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useBackStep(isInside: boolean, step: () => void): void {
  const latest = useRef(step)
  useEffect(() => {
    latest.current = step
  })
  useEffect(() => (isInside ? openThings.add(() => latest.current()) : undefined), [isInside])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useSearching(words: string): Searching {
  const search = useFoodSearch({ initial: words })
  const field = useRef<HTMLInputElement>(null)
  const [isSearching, setSearching] = useState(false)

  function leave(): void {
    setSearching(false)
    search.setQ('')
    field.current?.blur()
  }

  useBackStep(isSearching, leave)
  return { search, field, isSearching, begin: () => setSearching(true), leave }
}
