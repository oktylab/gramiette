'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { OneMeal } from '@/features/library/meal/OneMeal'
import { NewRecipe } from './NewRecipe'
import { OneRecipe } from './OneRecipe'

// One exported page serves every id, so the id is read from the address.
export function RecipeScreen(): ReactElement {
  const id = usePathname().split('/').findLast(Boolean) ?? 'new'
  const params = useSearchParams()
  if (id === 'new') return <NewRecipe />
  if (params.get('group')) return <OneMeal id={id} />
  return <OneRecipe key={id} id={id} isEdited={!!params.get('edit')} />
}
