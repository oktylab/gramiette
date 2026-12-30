'use client'
import { type ReactElement, useState } from 'react'
import { FoodRow } from '@/components/food/row/FoodRow'
import { useAmountText } from '@/components/food/amount/useAmountText'
import { Row, Stepper } from '@/components/ui'
import { MOST_RECIPE_SERVINGS } from '@/config/limits'
import { type Recipe, recipes } from '@/contracts/recipes'
import { openPage } from '@/page/address/openPage'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { foodIcon } from '@/rules/foods/foodIcon'
import { tryNutrients } from '@/rules/nutrients/amounts'
import { inputOf, resizedInput, scaleAmount } from './recipeInput'

export function RecipeFoods({ recipe }: { recipe: Recipe }): ReactElement {
  const { t } = useApp()
  const amountText = useAmountText()
  const change = useChange()
  const { id, servings, split, ingredients } = recipe
  const [cookedFor, setCookedFor] = useState<number | null>(servings)
  const factor = (cookedFor || servings) / servings
  const params = { id }

  const keepSize = (size: number): Promise<boolean> =>
    change({
      changed: recipes,
      work: () => ask(recipes.change, { params, body: resizedInput(recipe, size) }),
      done: t('library.nowMakes', { n: size }),
      about: recipe.name,
      undo: () => ask(recipes.change, { params, body: inputOf(recipe) }),
    })

  return (
    <div className="sect-b">
      {!split && (
        <Row title={t('library.makeFor')}>
          <span className="lib-step">
            <Stepper
              value={cookedFor}
              onChange={setCookedFor}
              min={0.5}
              max={MOST_RECIPE_SERVINGS}
              ariaLabel={t('library.makeFor')}
            />
          </span>
        </Row>
      )}
      {!!cookedFor && factor !== 1 && (
        <Row icon="check" title={t('library.keepSize')} onClick={() => void keepSize(cookedFor)} />
      )}
      {ingredients.map(({ recipeId, amount, unit, snapshot }, index) => {
        const { name, icon, imageUrl = null } = snapshot
        const scaled = scaleAmount(amount, unit, factor)
        return (
          <FoodRow
            key={index}
            name={tidyName(name)}
            icon={icon ?? foodIcon(name)}
            pic={imageUrl}
            sub={amountText(snapshot, scaled, unit)}
            kcal={tryNutrients(snapshot, { amount: scaled, unit })?.nutrients.energy}
            onOpen={recipeId ? () => openPage(`/recipes/${recipeId}`) : undefined}
          />
        )
      })}
    </div>
  )
}
