'use client'
import { type ReactElement, useState } from 'react'
import type { Item } from '@/components/food/item/item'
import { type SheetFood, sheetFoodFromFood } from '@/components/food/item/sheetFood'
import { Header, SearchField, Waits } from '@/components/ui'
import { FoodSheet } from '@/components/food/sheet/FoodSheet'
import { OwnList } from '@/features/library/list/OwnList'
import { RecipePane } from '@/features/library/list/RecipePane'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { usePane } from '@/page/gestures/usePane'
import { mealAt } from '@/rules/meals/mealTimes'

export function LibraryScreen(): ReactElement {
  const { t, user } = useApp()
  const [query, setQuery] = useState('')
  const [food, setFood] = useState<SheetFood | null>(null)
  const pane = usePane((id) => `/recipes/${id}`)

  const open = (item: Item): void =>
    item.kind === 'recipe' ? pane.open(item.recipe.id) : setFood(sheetFoodFromFood(item.food))
  return (
    <>
      <Header title={t('library.title')} back={{ label: t('tab.you'), to: '/you' }} />
      <div className={pane.id ? 'lib-split' : undefined}>
        <div className="min-w-0">
          <SearchField still value={query} onChange={setQuery} placeholder={t('library.find')} />
          <Waits name="library">
            <OwnList query={query} chosenId={pane.id} onOpen={open} />
          </Waits>
        </div>
        {pane.id && (
          <div className="lib-pane">
            <Waits name="library.recipe">
              <RecipePane key={pane.id} id={pane.id} onGone={pane.close} />
            </Waits>
          </div>
        )}
      </div>
      <FoodSheet
        open={!!food}
        onClose={() => setFood(null)}
        food={food}
        date={localISO()}
        meal={mealAt(user.settings)}
      />
    </>
  )
}
