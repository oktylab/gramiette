'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { useAnswer } from '@/page/api/useAnswer'
import { goBack } from '@/page/gestures/goBack'
import { draftOf } from './draftStart'
import { Loaded } from './Loaded'
import { RecipeEditor } from './RecipeEditor'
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
