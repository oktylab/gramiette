'use client'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { RecipeView } from '@/features/library/recipe/view/RecipeView'
import { useData } from '@/page/api/useData'

interface RecipePaneProps {
  id: string
  onGone: () => void
}

// Beside the list on a wide screen. From the list that is there already, so it stands at once.
export function RecipePane({ id, onGone }: RecipePaneProps): ReactElement | null {
  const recipe = useData(recipes.list, {}).items.find((item) => item.id === id)
  return recipe ? <RecipeView key={recipe.updatedAt} pane recipe={recipe} onGone={onGone} /> : null
}
