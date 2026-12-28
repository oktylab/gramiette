'use client'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { savedMeals } from '@/contracts/savedMeals'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { draftOfCopy, draftOfMeal } from './draftStart'
import { Loaded } from './Loaded'
import { EMPTY_DRAFT } from './recipeDraft'
import { RecipeEditor } from './RecipeEditor'

// Empty, from a copy (?copy=<id>) or from a saved meal (?group=<id>).
export function NewRecipe(): ReactElement {
  const { t } = useApp()
  const params = useSearchParams()
  const copyId = params.get('copy')
  const mealId = params.get('group')
  const original = useAnswer(recipes.get, copyId ? { params: { id: copyId } } : null)
  const meals = useAnswer(savedMeals.list, mealId ? {} : null)
  if (copyId)
    return <Loaded answer={original}>{({ recipe }) => <RecipeEditor start={draftOfCopy(recipe, t)} />}</Loaded>
  if (!mealId) return <RecipeEditor start={EMPTY_DRAFT} />
  return (
    <Loaded answer={meals}>
      {({ items }) => {
        const meal = items.find(({ id }) => id === mealId)
        return <RecipeEditor start={meal ? draftOfMeal(meal) : EMPTY_DRAFT} />
      }}
    </Loaded>
  )
}
