'use client'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { draftOf } from '@/features/library/editor/recipeDraft'
import { RecipeEditor } from '@/features/library/editor/RecipeEditor'
import { useData } from '@/page/api/useData'
import { goBack } from '@/page/gestures/pages/goBack'
import { RecipeView } from './RecipeView'

export function OneRecipe({ id, isEdited }: { id: string; isEdited: boolean }): ReactElement {
  const { recipe } = useData(recipes.get, { params: { id } })
  if (isEdited) return <RecipeEditor id={id} start={draftOf(recipe)} />
  return <RecipeView key={recipe.updatedAt} recipe={recipe} onGone={() => goBack('/library')} />
}
