import { type ReactElement, useState } from 'react'
import { recipeWeight } from '@/shared/calculations/foods/recipeSums'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import { FoodAllNutrients } from '@/frontend/components/foods/facts/FoodAllNutrients'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { FoodSplitLazy } from '@/frontend/components/foods/split/FoodSplitLazy'
import { UiCard, UiDetailHead, UiChoice, UiButton, UiLater } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { foodCount } from '@/frontend/utils/foods/foodItem'
import { mealAt } from '@/frontend/utils/foods/foodMealTimes'
import { sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { useLibraryRecipeMenu } from '@/frontend/features/library/hooks/useLibraryRecipeMenu'
import { type LibraryRecipeShare, shareNutrition } from '@/frontend/features/library/utils/libraryRecipeText'
import { LibraryRecipeFoods } from './LibraryRecipeFoods'
import { LibraryNotesCard } from './LibraryNotesCard'
import { LibraryTotals } from './LibraryTotals'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeViewProps {
  food: RecipeFood
  isPane?: boolean
  onGone: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeView({ food, isPane, onGone }: LibraryRecipeViewProps): ReactElement {
  const { t, fmt, user } = useApp()
  const menu = useLibraryRecipeMenu(food, onGone)
  const [shown, setShown] = useState<LibraryRecipeShare>('portion')
  const [isAdding, setIsAdding] = useState(false)
  const [at, setAt] = useState(() => ({ date: clockCalendar.localISO(), meal: mealAt(user.settings) }))
  const { name, recipe } = food
  const { servings, split, ingredients, notes } = recipe
  const weightG = recipeWeight(food)
  const { nutrients, flags } = shareNutrition(food, shown)
  const portions = t(servings === 1 ? 'library.portions.one' : 'library.portions', { n: fmt.num(servings) })
  const each =
    !!weightG && servings !== 1 && t('library.each', { portions, g: fmt.grams(Math.round(weightG / servings)) })
  const shares: { value: LibraryRecipeShare; label: string }[] = [
    { value: 'portion', label: t('library.per.portion') },
    ...(servings === 1 ? [] : [{ value: 'whole' as const, label: t('library.per.whole') }]),
    ...(weightG && !split ? [{ value: '100' as const, label: '100 g' }] : []),
  ]
  const sub = split ? foodCount(ingredients.length, t) : each || portions
  return (
    <>
      <UiDetailHead title={name} sub={sub} back="/library" isPane={isPane} menu={menu} />
      <div
        className={isPane ? 'grid gap-group' : 'grid grid-cols-1 items-start gap-group wide:grid-cols-2 wide:gap-16'}
      >
        <UiCard look="flush" as={<section className="grid gap-18" />}>
          {shares.length > 1 && <UiChoice label={t('library.per')} options={uiChoices(shares, shown, setShown)} />}
          <LibraryTotals nutrients={nutrients} flags={flags} />
          <UiButton look="primary" onClick={() => setIsAdding(true)}>
            {t('library.addTo')}
          </UiButton>
        </UiCard>
        <div className="grid min-w-0 gap-group">
          <LibraryRecipeFoods food={food} />
          <FoodAllNutrients nutrients={nutrients} flags={flags} date={clockCalendar.localISO()} />
          {notes && <LibraryNotesCard notes={notes} />}
        </div>
      </div>
      <FoodSheet
        isOpen={isAdding && !split}
        onClose={() => setIsAdding(false)}
        food={sheetFoodFromFood(food)}
        date={at.date}
        meal={at.meal}
        sourceKind="recipe"
      />
      <UiLater>
        <FoodSplitLazy food={isAdding && split ? food : null} at={at} onAt={setAt} onClose={() => setIsAdding(false)} />
      </UiLater>
    </>
  )
}
