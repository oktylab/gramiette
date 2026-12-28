'use client'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { savedMeals } from '@/contracts/savedMeals'
import { MealView } from '@/features/library/meal/MealView'
import { RecipeView } from '@/features/library/recipe/RecipeView'
import { ProductPane } from '@/features/supplements'
import { useAnswer } from '@/page/api/useAnswer'
import type { Chosen } from './chosen'

interface ChosenPaneProps {
  chosen: Chosen
  onGone: () => void
}

// Beside the list on a wide screen. From the lists that are there already, so it stands at once.
export function ChosenPane({ chosen: { kind, id }, onGone }: ChosenPaneProps): ReactElement | null {
  const recipeList = useAnswer(recipes.list, kind === 'recipe' ? {} : null)
  const mealList = useAnswer(savedMeals.list, kind === 'meal' ? {} : null)
  if (kind === 'supplement') return <ProductPane id={id} onGone={onGone} />
  const recipe = recipeList.data?.items.find((item) => item.id === id)
  if (recipe) return <RecipeView key={recipe.updatedAt} pane recipe={recipe} onGone={onGone} />
  const meal = mealList.data?.items.find((item) => item.id === id)
  return meal ? <MealView pane meal={meal} onGone={onGone} /> : null
}
