'use client'
import { type ReactElement, useState } from 'react'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { type FoodSheetFood, sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { UiHeader, UiSearchField, UiWaitCard, UiWaitRows, UiWaiting } from '@/frontend/components/ui'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { LibraryOwnList } from '@/frontend/features/library/components/list/LibraryOwnList'
import { LibraryRecipePane } from '@/frontend/features/library/components/list/LibraryRecipePane'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { useLibraryPane } from '@/frontend/features/library/hooks/useLibraryPane'
import { mealAt } from '@/frontend/utils/foods/foodMealTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryScreen(_props: LibraryScreenProps): ReactElement {
  const { t, user } = useApp()
  const [query, setQuery] = useState('')
  const [food, setFood] = useState<FoodSheetFood | null>(null)
  const pane = useLibraryPane((id) => `/recipes/${id}`)

  const open = (item: FoodItem): void => (item.recipe ? pane.open(item.id) : setFood(sheetFoodFromFood(item)))
  return (
    <>
      <UiHeader title={t('library.title')} back={{ label: t('tab.you'), to: '/you' }} />
      <div
        className={
          pane.id ? 'wide:grid wide:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] wide:items-start wide:gap-28' : undefined
        }
      >
        <div className="min-w-0">
          <UiSearchField value={query} onChange={setQuery} placeholder={t('library.find')} />
          <UiWaiting fallback={<UiWaitRows count={8} />}>
            <LibraryOwnList query={query} chosenId={pane.id} onOpen={open} />
          </UiWaiting>
        </div>
        {pane.id && (
          <div className="wide:sticky wide:top-[calc(var(--spacing-safe-t)+16px)] wide:no-scrollbar wide:max-h-[calc(100dvh-var(--spacing-safe-t)-var(--spacing-safe-b)-32px)] wide:min-w-0 wide:overflow-y-auto">
            <UiWaiting fallback={<UiWaitCard />}>
              <LibraryRecipePane key={pane.id} id={pane.id} onGone={pane.close} />
            </UiWaiting>
          </div>
        )}
      </div>
      <FoodSheet
        isOpen={!!food}
        onClose={() => setFood(null)}
        food={food}
        date={clockCalendar.localISO()}
        meal={mealAt(user.settings)}
      />
    </>
  )
}
