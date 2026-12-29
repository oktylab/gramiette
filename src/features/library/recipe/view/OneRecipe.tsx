'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { useAnswer } from '@/page/api/useAnswer'
import { goBack } from '@/page/gestures/pages/goBack'
import { draftOf } from '@/features/library/recipe/edit/draftStart'
import { Loaded } from '@/features/library/recipe/Loaded'
import { RecipeEditor } from '@/features/library/recipe/edit/RecipeEditor'
import { RecipeView } from './RecipeView'

export function OneRecipe({ id, isEdited }: { id: string; isEdited: boolean }): ReactElement {
  const router = useRouter()
  const answer = useAnswer(recipes.get, { params: { id } })
  return (
    <Loaded answer={answer}>
      {({ recipe }) =>
        isEdited ? (
          <RecipeEditor id={id} start={draftOf(recipe)} />
        ) : (
          <RecipeView key={recipe.updatedAt} recipe={recipe} onGone={() => goBack(router, '/library')} />
        )
      }
    </Loaded>
  )
}
