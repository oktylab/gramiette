import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { draftOfCopy } from './recipeDraft'
import { RecipeEditor } from './RecipeEditor'

export function CopiedRecipe({ id }: { id: string }): ReactElement {
  const { t } = useApp()
  const { recipe } = useData(recipes.get, { params: { id } })
  return <RecipeEditor start={draftOfCopy(recipe, t)} />
}
