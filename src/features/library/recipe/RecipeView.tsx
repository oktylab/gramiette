'use client'
import { type ReactElement, useState } from 'react'
import { type AmountText, useAmountText } from '@/components/food/amount/useAmountText'
import { AllNutrients } from '@/components/food/facts/AllNutrients'
import { foodCount } from '@/components/food/item/item'
import { sheetFoodFromRecipe } from '@/components/food/item/sheetFood'
import { FoodSheet } from '@/components/food/sheet/FoodSheet'
import { SplitSheet } from '@/components/food/split/SplitSheet'
import { DetailHead, type MenuItem, Segmented } from '@/components/ui'
import { type Recipe, recipes } from '@/contracts/recipes'
import type { T } from '@/i18n'
import { openPage } from '@/page/address/openPage'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { tidyName } from '@/page/format/foodName'
import type { Fmt } from '@/page/format/makeFormat'
import { shareText } from '@/page/native/files/share'
import { mealAt } from '@/rules/meals/mealTimes'
import { scaleNutrients } from '@/rules/nutrients/amounts'
import { RecipeFoods } from './RecipeFoods'
import { RecipeNotes } from './RecipeNotes'
import { sumsText } from './sumsText'
import { Totals } from './Totals'

const HUNDRED_G = 100

interface RecipeViewProps {
  recipe: Recipe
  pane?: boolean
  onGone: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

type Shown = 'portion' | 'whole' | '100'

interface RecipeMenuOptions {
  onGone: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function recipeText(recipe: Recipe, t: T, fmt: Fmt, amountText: AmountText): string {
  const { name, servings, ingredients, nutrition, notes } = recipe
  const foods = ingredients.map(
    (item) => `${amountText(item.snapshot, item.amount, item.unit)} ${tidyName(item.snapshot.name)}`,
  )
  const portion = t('library.perPortion.out', { sums: sumsText(nutrition.perServing, t, fmt, nutrition.flags) })
  const written = notes ? ['', notes] : []
  return [name, t('library.portions', { n: fmt.num(servings) }), '', ...foods, '', portion, ...written].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function shareShown(shown: Shown, { servings, nutrition }: Pick<Recipe, 'servings' | 'nutrition'>): number {
  const { weightG } = nutrition
  if (shown === 'portion') return 1 / servings
  if (shown === 'whole') return 1
  return weightG ? HUNDRED_G / weightG : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function shareAsText(title: string, text: string, t: T): Promise<void> {
  const how = await shareText(title, text)
  if (how === 'shared') return
  toast(t(how === 'copied' ? 'library.copied' : 'library.copy.error'), { bad: how === 'failed' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useRecipeMenu({ onGone }: RecipeMenuOptions): (recipe: Recipe) => MenuItem[] {
  const { t, fmt } = useApp()
  const amountText = useAmountText()
  const change = useChange()

  async function remove(recipe: Recipe): Promise<void> {
    const { id } = recipe
    const isGone = await change({
      changed: recipes,
      work: () => ask(recipes.remove, { params: { id } }),
      done: t('common.deleted'),
      about: recipe.name,
      icon: 'trash',
      undo: ({ undo }) => ask(recipes.restore, { body: undo }),
    })
    if (isGone) onGone()
  }

  return (recipe) => [
    { label: t('common.edit'), icon: 'pencil', onClick: () => openPage(`/recipes/${recipe.id}?edit=1`) },
    { label: t('common.duplicate'), icon: 'copy', onClick: () => openPage(`/recipes/new?copy=${recipe.id}`) },
    {
      label: t('library.share'),
      icon: 'share',
      onClick: () => void shareAsText(recipe.name, recipeText(recipe, t, fmt, amountText), t),
    },
    { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove(recipe) },
  ]
}
