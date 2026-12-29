'use client'
import { type ReactElement, useState } from 'react'
import { type Item, SearchField, type SheetFood, sheetFoodFromFood } from '@/components/food'
import { Header } from '@/components/ui'
import { FoodSheet } from '@/features/food'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { usePane } from '@/page/gestures/usePane'
import { mealAt } from '@/rules/meals/mealTimes'
import { OwnList } from './OwnList'
import { RecipePane } from './RecipePane'

// What the person made or keeps, to tidy it up. To log one of them there is the same list where food is added.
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
          <OwnList query={query} chosenId={pane.id} onOpen={open} />
        </div>
        {pane.id && (
          <div className="lib-pane">
            <RecipePane key={pane.id} id={pane.id} onGone={pane.close} />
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
