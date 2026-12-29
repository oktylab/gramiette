'use client'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { recipes } from '@/contracts/recipes'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { draftOfCopy } from './draftStart'
import { Loaded } from '@/features/library/recipe/Loaded'
import { EMPTY_DRAFT } from './recipeDraft'
import { RecipeEditor } from './RecipeEditor'

// Empty or from a copy (?copy=<id>).
export function NewRecipe(): ReactElement {
  const { t } = useApp()
  const copyId = useSearchParams().get('copy')
  const original = useAnswer(recipes.get, copyId ? { params: { id: copyId } } : null)
  if (!copyId) return <RecipeEditor start={EMPTY_DRAFT} />
  return <Loaded answer={original}>{({ recipe }) => <RecipeEditor start={draftOfCopy(recipe, t)} />}</Loaded>
}
