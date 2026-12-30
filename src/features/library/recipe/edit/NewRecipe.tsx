'use client'
import type { ReactElement } from 'react'
import { CopiedRecipe } from './CopiedRecipe'
import { EMPTY_DRAFT } from './recipeDraft'
import { RecipeEditor } from './RecipeEditor'
import { useQuery } from '@/page/address/useQuery'

// Empty or from a copy (?copy=<id>).
export function NewRecipe(): ReactElement {
  const id = useQuery().get('copy')
  return id ? <CopiedRecipe id={id} /> : <RecipeEditor start={EMPTY_DRAFT} />
}
