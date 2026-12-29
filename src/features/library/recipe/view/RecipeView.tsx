'use client'
import { type ReactElement, useState } from 'react'
import { foodCount, sheetFoodFromRecipe } from '@/components/food'
import { DetailHead, Segmented } from '@/components/ui'
import type { Recipe } from '@/contracts/recipes'
import { AllNutrients, FoodSheet, SplitSheet } from '@/features/food'
import { Totals } from '@/features/library/Totals'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { mealAt } from '@/rules/meals/mealTimes'
import { scaleNutrients } from '@/rules/nutrients/nutrientsFor'
import { RecipeFoods } from './RecipeFoods'
import { RecipeNotes } from './RecipeNotes'
import { shareShown, type Shown } from './shareShown'
import { useRecipeMenu } from './useRecipeMenu'

interface RecipeViewProps {
  recipe: Recipe
  /** it stands beside the list, not on a page of its own */
  pane?: boolean
  onGone: () => void
}

export function RecipeView({ recipe, pane, onGone }: RecipeViewProps): ReactElement {
  const { t, fmt, user } = useApp()
  const menu = useRecipeMenu({ onGone })
  const [shown, setShown] = useState<Shown>('portion')
  const [isAdding, setAdding] = useState(false)
  const [at, setAt] = useState(() => ({ date: localISO(), meal: mealAt(user.settings) }))
  const { name, servings, split, ingredients, notes, nutrition } = recipe
  const { weightG, total, flags } = nutrition
  const nutrients = scaleNutrients(total, shareShown(shown, recipe))
  const portions = t(servings === 1 ? 'library.portions.one' : 'library.portions', { n: fmt.num(servings) })
  const each =
    !!weightG && servings !== 1 && t('library.each', { portions, g: fmt.grams(Math.round(weightG / servings)) })
  const shares: { value: Shown; label: string }[] = [
    { value: 'portion', label: t('library.per.portion') },
    ...(servings === 1 ? [] : [{ value: 'whole' as const, label: t('library.per.whole') }]),
    ...(weightG && !split ? [{ value: '100' as const, label: '100 g' }] : []),
  ]
  return (
    <>
      <DetailHead
        title={name}
        sub={split ? foodCount(ingredients.length, t) : each || portions}
        back="/library"
        pane={pane}
        menu={menu(recipe)}
      />
      <div className={pane ? 'grid gap-[var(--gap)]' : 'lib-detail'}>
        <section className="card lib-sum">
          {shares.length > 1 && (
            <Segmented label={t('library.per')} value={shown} onChange={setShown} options={shares} />
          )}
          <Totals nutrients={nutrients} flags={flags} />
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            {t('library.addTo')}
          </button>
        </section>
        <div className="grid min-w-0 gap-[var(--gap)]">
          <RecipeFoods recipe={recipe} />
          <AllNutrients nutrients={nutrients} flags={flags} date={localISO()} />
          {notes && <RecipeNotes notes={notes} />}
        </div>
      </div>
      <FoodSheet
        open={isAdding && !split}
        onClose={() => setAdding(false)}
        food={sheetFoodFromRecipe(recipe, t)}
        date={at.date}
        meal={at.meal}
        sourceKind="recipe"
      />
      <SplitSheet recipe={isAdding && split ? recipe : null} at={at} onAt={setAt} onClose={() => setAdding(false)} />
    </>
  )
}
