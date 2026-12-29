'use client'
import { type ReactElement, useState } from 'react'
import { Row, Stepper } from '@/components/ui'
import { MOST_RECIPE_SERVINGS } from '@/config/amounts'
import { type Recipe, recipes } from '@/contracts/recipes'
import { nutrientsOf } from '@/features/library/nutrientsOf'
import { scaleAmount } from '@/features/library/scaleAmount'
import { useAmountText } from '@/features/library/useAmountText'
import { useChange } from '@/page/api/useChange'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { inputOf, resizedInput } from '@/features/library/recipe/edit/recipeInput'

// What is in it, for as many portions as it is cooked for this time.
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
      {ingredients.map(({ recipeId, amount, unit, snapshot }, index) => (
        <Row
          key={index}
          href={recipeId ? `/recipes/${recipeId}` : undefined}
          chevron={!!recipeId}
          title={<span className="clamp">{tidyName(snapshot.name)}</span>}
          subtitle={nutrientsOf(snapshot, amount, unit)?.energy === undefined ? t('library.noEnergy') : undefined}
          value={amountText(snapshot, scaleAmount(amount, unit, factor), unit)}
        />
      ))}
    </div>
  )
}
