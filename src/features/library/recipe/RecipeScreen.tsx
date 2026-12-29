'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { NewRecipe } from './edit/NewRecipe'
import { OneRecipe } from './view/OneRecipe'

// One exported page serves every id, so the id is read from the address.
export function RecipeScreen(): ReactElement {
  const id = usePathname().split('/').findLast(Boolean) ?? 'new'
  const isEdited = !!useSearchParams().get('edit')
  if (id === 'new') return <NewRecipe />
  return <OneRecipe key={id} id={id} isEdited={isEdited} />
}
